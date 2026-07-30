// Simulated query engine.
//
// This is intentionally NOT a real KQL parser/interpreter. Grading real ad-hoc
// query languages correctly is a large undertaking on its own; for the MVP we
// do lightweight, honest pattern-matching: we look for field/operator/value
// tokens in the user's query text, resolve each field against the actual log
// schema, and use that to (a) decide which log rows to "return" as results,
// and (b) score the query against the scenario's expected_detection checklist
// (see lib/gradingEngine.js).
//
// What this engine can do:
//  - Resolve loosely-typed field names (SourceIP, source_ip, sourceip, ...)
//    against the real log row keys, so filtering only matches on the field
//    the user actually named — not "any field that happens to contain the
//    value" (that used to be a real bug: a query on the wrong field could
//    still "match" just because the value showed up somewhere else).
//  - Handle ==, !=, :, >, >=, <, <= and quoted string values.
//  - Handle top-level `or` chains (each side of `or` is its own AND'd group).
//  - Give a lightweight `summarize <agg>(...) by <field(s)>` count()/dcount()
//    aggregation, since most reference queries in this app are aggregation
//    queries and showing raw ungrouped rows for those was misleading.
//
// What it deliberately does NOT do: real KQL grammar, joins, nested
// parentheses/precedence, or arbitrary aggregation functions. If a field or
// expression can't be resolved (e.g. `TimeGenerated > ago(2h)`), that clause
// is treated as a no-op rather than either silently matching everything or
// zeroing out legitimate results.
//
// A second entry point, runQueryAgainstTables(queryText, tableRegistry),
// adds one narrow extension on top of everything above: resolving the
// table name(s) named in the query text against a centralized table
// registry (see data/sentinel/index.js), plus a lightweight equi-join
// (single `on` field, inner/leftouter/leftanti) and `union` for the
// multi-table case. This is still not real KQL join semantics — no
// cross-product, no multi-key joins, no schema reshaping of the joined
// row — just enough to make the KQL curriculum's join/union lessons
// gradeable and give a real, merged-row results preview.

function normKey(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function buildFieldIndex(rows) {
  const index = new Map();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      const nk = normKey(key);
      if (!index.has(nk)) index.set(nk, key);
    }
  }
  return index;
}

// Real SOC log schemas name the "same" concept differently across sources
// (SecurityEvent's IpAddress vs. a raw Windows log's source_ip). These groups
// let a query written in canonical KQL-schema field names still resolve
// against whichever synonym a given scenario's log fixture actually uses.
const FIELD_ALIAS_GROUPS = [
  ['ipaddress', 'sourceip', 'ip', 'clientip', 'ipaddr', 'remoteip', 'localip'],
  ['targetusername', 'targetuser', 'username', 'user', 'account', 'accountname', 'accountupn'],
  ['sourcehost', 'requestinghost', 'host', 'hostname', 'computer', 'devicename', 'deviceid'],
  ['ticketlifetime', 'ticketlifetimehours', 'lifetime'],
  ['ticketencryptiontype', 'encryptiontype', 'encryption'],
  ['servicename', 'service'],
  ['eventid', 'eventcode', 'event'],
  // Centralized-table additions (see data/sentinel/) — email, identity, and
  // threat-intel field synonyms needed for join `on`-clauses and cross-table
  // where filters in the KQL curriculum's join/union/capstone lessons.
  ['recipientemailaddress', 'recipient', 'upn', 'userprincipalname'],
  ['senderfromaddress', 'sender'],
  ['networkmessageid'],
  ['sha256', 'filehash', 'attachmenthash', 'indicatorvalue'],
  ['alertid'],
  ['urldomain', 'domain'],
];

function resolveField(token, fieldIndex) {
  const nk = normKey(token);
  if (!nk) return null;
  if (fieldIndex.has(nk)) return fieldIndex.get(nk);

  const group = FIELD_ALIAS_GROUPS.find((g) => g.includes(nk));
  if (group) {
    for (const alias of group) {
      if (fieldIndex.has(alias)) return fieldIndex.get(alias);
    }
  }

  for (const [candidateKey, actualKey] of fieldIndex) {
    if (Math.min(nk.length, candidateKey.length) >= 3 && (candidateKey.includes(nk) || nk.includes(candidateKey))) {
      return actualKey;
    }
  }
  return null;
}

// A parenthesized/bracketed group is either a genuine subquery (KQL's
// `join kind=leftanti (SecurityEvent | where ...)`, SPL's subsearch
// `[search ... ]`, SQL's `NOT EXISTS (SELECT ...)`) or just boolean grouping
// (`AND (CommandLine LIKE '%a%' OR CommandLine LIKE '%b%')`). Only the
// former is unsimulable and needs dropping — stripping the latter would
// silently delete real, valid filter conditions. A subquery is recognized
// by containing a nested query keyword or a pipe stage; plain grouping
// doesn't, so it's left in place (the stray parens don't interfere with
// condition scanning or the `or` split around them).
function stripParenthesizedContent(text) {
  let result = text;
  for (let i = 0; i < 5; i++) {
    const before = result;
    result = result.replace(/[([]([^()[\]]*)[)\]]/g, (whole, inner) => {
      return /\b(select|search)\b/i.test(inner) || inner.includes('|') ? ' ' : whole;
    });
    if (result === before) break;
  }
  return result;
}

function parseNumeric(value) {
  const match = String(value).match(/-?\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : null;
}

// field OP "quoted value" | field OP 'quoted value' | field OP bareValue
// OP includes each language's keyword operators alongside the symbolic
// ones: KQL's has/contains/startswith/endswith, and SQL's LIKE/NOT LIKE —
// all at least as idiomatic in real usage as `field == "value"`.
const CONDITION_PATTERN =
  '([a-zA-Z_]\\w*)\\s*(>=|<=|!=|==|:|=|>|<|!has\\b|\\bhas\\b|!contains\\b|\\bcontains\\b|\\bstartswith\\b|\\bendswith\\b|\\bnot\\s+like\\b|\\blike\\b)\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s()|,]+))';

function extractConditions(text) {
  const conditions = [];
  const re = new RegExp(CONDITION_PATTERN, 'gi');
  let match;
  while ((match = re.exec(text)) !== null) {
    const field = match[1].toLowerCase();
    const op = match[2].toLowerCase().replace(/\s+/g, ' ').trim();
    const rawValue = match[3] ?? match[4] ?? match[5] ?? '';
    conditions.push({ field, op, value: rawValue.toLowerCase() });
  }
  return conditions;
}

// SPL writes wildcards as field="*value*" and SQL writes them via
// LIKE '%value%' — both are just glob-style contains/prefix/suffix
// matching. Normalize % to * and interpret leading/trailing *.
function matchesWildcard(rowValue, rawPattern) {
  const pattern = rawPattern.replace(/%/g, '*');
  if (!pattern.includes('*')) return rowValue === pattern || rowValue.includes(pattern);

  const startsWithStar = pattern.startsWith('*');
  const endsWithStar = pattern.endsWith('*');
  const core = pattern.replace(/^\*+|\*+$/g, '');
  if (!core) return true; // pattern was just "*"/"%": matches anything

  if (startsWithStar && endsWithStar) return rowValue.includes(core);
  if (endsWithStar) return rowValue.startsWith(core);
  if (startsWithStar) return rowValue.endsWith(core);
  return core.split('*').every((part) => part === '' || rowValue.includes(part));
}

function matchCondition(row, condition, fieldIndex) {
  const resolved = resolveField(condition.field, fieldIndex);
  // The field concept doesn't exist anywhere in this log source at all
  // (e.g. a KQL `TimeGenerated`/`ago()` clause against data with no
  // timestamp-range concept) — unsimulable, so don't let it block results.
  if (!resolved) return true;
  // The field exists in this log source's schema, just not on this
  // particular row (e.g. a logon event has no CommandLine) — that's a
  // real mismatch, not a no-op, so the condition correctly fails here.
  if (row[resolved] === undefined) return false;

  const rowValue = String(row[resolved]).toLowerCase();
  const target = condition.value;

  switch (condition.op) {
    case '!=':
      return rowValue !== target;
    case '!has':
    case '!contains':
      return !rowValue.includes(target);
    case 'not like':
      return !matchesWildcard(rowValue, target);
    case ':':
    case 'has':
    case 'contains':
      return rowValue.includes(target);
    case 'like':
      return matchesWildcard(rowValue, target);
    case 'startswith':
      return rowValue.startsWith(target);
    case 'endswith':
      return rowValue.endsWith(target);
    case '>':
    case '>=':
    case '<':
    case '<=': {
      const a = parseNumeric(rowValue);
      const b = parseNumeric(target);
      if (a === null || b === null) return true; // can't compare numerically: don't block
      if (condition.op === '>') return a > b;
      if (condition.op === '>=') return a >= b;
      if (condition.op === '<') return a < b;
      return a <= b;
    }
    case '==':
    case '=':
    default:
      // SPL idiomatically writes wildcard/contains matching as
      // field="*value*" rather than a dedicated operator, so "=" needs to
      // recognize glob wildcards the same way LIKE does.
      return matchesWildcard(rowValue, target);
  }
}

// Splits on top-level `or`, filters rows against each group's AND'd
// conditions, and unions the results (OR of ANDs).
function filterRows(text, rows, fieldIndex) {
  const orGroups = text
    .split(/\bor\b/i)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((group) => extractConditions(group))
    // A branch with nothing recognizable in it can't be evaluated, so it's
    // dropped rather than treated as "always true" — otherwise one
    // unparseable side of an `or` would silently defeat the other side's
    // filtering (e.g. `X == 1 or Y has "z"` where `has` wasn't recognized
    // would make the whole filter match every row).
    .filter((conditions) => conditions.length > 0);

  if (orGroups.length === 0) return rows; // nothing recognizable anywhere: don't over-filter

  return rows.filter((row) => orGroups.some((conditions) => conditions.every((c) => matchCondition(row, c, fieldIndex))));
}

// Each language names aggregates differently:
//  - KQL:        Alias = fn(field)              e.g. FailedUsers = dcount(TargetUserName)
//  - SPL:        fn(field) as Alias, or bare fn  e.g. dc(TargetUserName) as FailedUsers | count as Attempts
//  - SolarWinds: fn(field) AS Alias in a SELECT list that also contains
//                plain (non-aggregate) column references
// `allowBareNames` is only set for the pipe dialects (KQL/SPL), where every
// token in the clause really is an aggregate expression. In a SQL SELECT
// list a bare word is far more likely to be a plain column (e.g. SourceIP)
// than a parenthesis-less aggregate, so bare tokens are just skipped there.
// A plain clauseText.split(',') would break on arg_max(TimeGenerated, *)'s
// internal comma — this splits only on commas OUTSIDE parentheses, so a
// multi-argument aggregate stays one token while Alias1 = fn(...), Alias2 =
// fn(...) still splits into separate ones.
function splitTopLevel(clauseText) {
  const tokens = [];
  let depth = 0;
  let current = '';
  for (const ch of clauseText) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      tokens.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) tokens.push(current);
  return tokens;
}

function parseAggregations(clauseText, { allowBareNames = false } = {}) {
  const tokens = splitTopLevel(clauseText).map((t) => t.trim()).filter(Boolean);
  const results = [];

  for (const token of tokens) {
    let match = token.match(/^([a-zA-Z_]\w*)\s*=\s*([a-zA-Z_]+)\s*\(([^)]*)\)$/);
    if (match) {
      results.push({ alias: match[1], fn: match[2].toLowerCase(), field: match[3].trim() || null });
      continue;
    }

    match = token.match(/^([a-zA-Z_]+)\s*\(([^)]*)\)\s*(?:as\s+([a-zA-Z_]\w*))?$/i);
    if (match) {
      const fn = match[1].toLowerCase();
      const field = match[2].trim() || null;
      const alias = match[3] || `${fn}${field ? '_' + field : ''}`;
      results.push({ alias, fn, field });
      continue;
    }

    if (allowBareNames) {
      match = token.match(/^([a-zA-Z_]+)\s*(?:as\s+([a-zA-Z_]\w*))?$/i);
      if (match) {
        const fn = match[1].toLowerCase();
        results.push({ alias: match[2] || fn, fn, field: null });
      }
    }
  }

  return results.length ? results : [{ alias: 'Count', fn: 'count', field: null }];
}

function distinctCount(groupRows, field, fieldIndex) {
  const resolved = resolveField(field, fieldIndex);
  return resolved ? new Set(groupRows.map((r) => r[resolved])).size : groupRows.length;
}

function distinctValues(groupRows, field, fieldIndex) {
  const resolved = resolveField(field, fieldIndex);
  return resolved ? Array.from(new Set(groupRows.map((r) => r[resolved]))).join(', ') : '';
}

// Comparable numeric value for arg_max/arg_min's sort field: try datetime
// first (most arg_max/arg_min lessons sort on a timestamp column), then a
// plain number, falling back to the raw string for lexical comparison.
function comparableValue(v) {
  const t = Date.parse(v);
  if (!Number.isNaN(t)) return t;
  const n = parseNumeric(v);
  return n !== null ? n : v;
}

function pickArgRow(groupRows, field, direction) {
  return groupRows.reduce((best, row) => {
    if (!best) return row;
    const a = comparableValue(row[field]);
    const b = comparableValue(best[field]);
    return direction * (a > b ? 1 : a < b ? -1 : 0) > 0 ? row : best;
  }, null);
}

// arg_max(SortColumn, *) / arg_min(SortColumn, *) — KQL's "give me the
// whole row with the highest/lowest SortColumn per group" pattern (most
// often "the latest event per entity"). `*` means every column from the
// winning row; naming specific columns instead copies only those.
function applyArgAggregate(out, groupRows, field, fieldIndex, direction) {
  const [sortToken, ...restTokens] = field.split(',').map((s) => s.trim());
  const sortField = resolveField(sortToken, fieldIndex);
  if (!sortField) return;
  const winner = pickArgRow(groupRows, sortField, direction);
  if (!winner) return;
  const wantAll = restTokens.length === 0 || restTokens.includes('*');
  if (wantAll) {
    Object.assign(out, winner);
  } else {
    for (const colToken of restTokens) {
      const colField = resolveField(colToken, fieldIndex);
      if (colField) out[colField] = winner[colField];
    }
  }
}

function parseTimespanToMs(sizeStr) {
  const m = String(sizeStr).trim().match(/^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d)$/i);
  if (!m) return null;
  const mult = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2].toLowerCase()];
  return parseFloat(m[1]) * mult;
}

function binValue(value, sizeMs) {
  const t = Date.parse(value);
  if (Number.isNaN(t)) return value;
  return new Date(Math.floor(t / sizeMs) * sizeMs).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function resolveGroupToken(token, fieldIndex) {
  const binMatch = token.match(/^bin\s*\(\s*([A-Za-z_]\w*)\s*,\s*([^)]+)\)$/i);
  if (binMatch) {
    const resolved = resolveField(binMatch[1], fieldIndex);
    const sizeMs = parseTimespanToMs(binMatch[2]);
    if (!resolved || !sizeMs) return null;
    return { field: resolved, transform: (v) => binValue(v, sizeMs), label: `bin(${resolved}, ${binMatch[2].trim()})` };
  }
  const resolved = resolveField(token, fieldIndex);
  return resolved ? { field: resolved, transform: (v) => v, label: resolved } : null;
}

function runAggregation(rows, fieldIndex, aggClause, groupByClause, aggOptions) {
  const groupSpecs = splitTopLevel(groupByClause)
    .map((token) => resolveGroupToken(token.trim(), fieldIndex))
    .filter(Boolean);

  if (groupSpecs.length === 0) return null;

  const aggregations = parseAggregations(aggClause, aggOptions);
  const groups = new Map();
  for (const row of rows) {
    const keyParts = groupSpecs.map((g) => g.transform(row[g.field]));
    const key = keyParts.join(' ');
    if (!groups.has(key)) groups.set(key, { groupRows: [], keyParts });
    groups.get(key).groupRows.push(row);
  }

  return Array.from(groups.values()).map(({ groupRows, keyParts }) => {
    const out = {};
    groupSpecs.forEach((g, i) => {
      out[g.label] = keyParts[i];
    });
    aggregations.forEach(({ alias, fn, field }) => {
      // SQL's COUNT(DISTINCT field) parses as fn "count" with field text
      // "DISTINCT field" — treat that combination as a distinct count.
      const distinctMatch = fn === 'count' && field && field.match(/^distinct\s+(.+)$/i);
      if (distinctMatch) {
        out[alias] = distinctCount(groupRows, distinctMatch[1].trim(), fieldIndex);
      } else if (fn === 'count') {
        out[alias] = groupRows.length;
      } else if ((fn === 'dcount' || fn === 'dc') && field) {
        out[alias] = distinctCount(groupRows, field, fieldIndex);
      } else if ((fn === 'make_set' || fn === 'values') && field) {
        out[alias] = distinctValues(groupRows, field, fieldIndex);
      } else if ((fn === 'arg_max' || fn === 'arg_min') && field) {
        applyArgAggregate(out, groupRows, field, fieldIndex, fn === 'arg_max' ? 1 : -1);
      } else {
        out[alias] = groupRows.length;
      }
    });
    return out;
  });
}

function finishAggregation(filteredRows, fieldIndex, aggClause, groupByClause, postWhereClause, aggOptions) {
  const aggregatedRows = runAggregation(filteredRows, fieldIndex, aggClause, groupByClause, aggOptions);
  if (!aggregatedRows) {
    return {
      rows: filteredRows,
      summary: `Could not resolve the group-by field(s) against this log source — showing ${filteredRows.length} filtered raw row(s) instead.`,
    };
  }

  const postConditions = extractConditions(postWhereClause);
  const finalRows =
    postConditions.length > 0
      ? aggregatedRows.filter((row) => postConditions.every((c) => matchCondition(row, c, buildFieldIndex(aggregatedRows))))
      : aggregatedRows;

  return {
    rows: finalRows,
    summary: `${finalRows.length} group(s) after aggregation (from ${filteredRows.length} matching raw row(s)).`,
  };
}

// KQL's `summarize <agg> by <fields>` and SPL's `stats <agg> by <fields>`
// share the same pipe-stage shape, so both are handled identically here.
function runPipeStyleAggregation(text, aggIdx, triggerWord, logRows, fieldIndex) {
  const preAggText = stripParenthesizedContent(text.slice(0, aggIdx));
  const filteredRows = filterRows(preAggText, logRows, fieldIndex);

  const afterTrigger = text.slice(aggIdx + triggerWord.length);
  const byMatch = afterTrigger.match(/^(.*?)\bby\b(.*)$/i);
  if (!byMatch) {
    return {
      rows: filteredRows,
      summary: `Found "${triggerWord}" but no "by <field>" clause — showing ${filteredRows.length} filtered raw row(s) instead.`,
    };
  }

  const [, aggClause, restClause] = byMatch;
  const groupByMatch = restClause.match(/^(.*?)(?:\||\bwhere\b|$)/i);
  const groupByClause = groupByMatch ? groupByMatch[1] : restClause;
  const postWhereClause = restClause.slice(groupByClause.length);

  return finishAggregation(filteredRows, fieldIndex, aggClause, groupByClause, postWhereClause, { allowBareNames: true });
}

// SQL-style (our SolarWinds dialect): aggregations live in SELECT ... FROM,
// row filters live in WHERE, group fields live in GROUP BY, and the
// post-aggregation filter lives in HAVING — structurally different from the
// pipe dialects, so it gets its own (still lightweight) handling.
function runSqlStyleAggregation(text, groupByIdx, groupByLength, logRows, fieldIndex) {
  const selectMatch = text.match(/\bselect\b([\s\S]*?)\bfrom\b/i);
  const aggClause = selectMatch ? selectMatch[1] : '';

  const whereMatch = text.slice(0, groupByIdx).match(/\bwhere\b/i);
  const rawFilterText = whereMatch
    ? stripParenthesizedContent(text.slice(whereMatch.index + whereMatch[0].length, groupByIdx))
    : '';
  const filteredRows = filterRows(rawFilterText, logRows, fieldIndex);

  const afterGroupBy = text.slice(groupByIdx + groupByLength);
  const havingMatch = afterGroupBy.match(/\bhaving\b/i);
  const groupByClause = havingMatch ? afterGroupBy.slice(0, havingMatch.index) : afterGroupBy;
  const postWhereClause = havingMatch ? afterGroupBy.slice(havingMatch.index + havingMatch[0].length) : '';

  return finishAggregation(filteredRows, fieldIndex, aggClause, groupByClause, postWhereClause);
}

function runRawFilter(text, logRows, fieldIndex) {
  const stripped = stripParenthesizedContent(text);
  const filteredRows = filterRows(stripped, logRows, fieldIndex);
  if (extractConditions(stripped).length === 0) {
    return {
      rows: filteredRows,
      summary: `No recognizable field/value conditions found — showing all ${filteredRows.length} row(s). Try "Field == value" syntax, e.g. EventID == 4625.`,
    };
  }
  return { rows: filteredRows, summary: `${filteredRows.length} row(s) matched out of ${logRows.length}.` };
}

/**
 * "Run" a query against a flat array of log rows for a given source.
 * Returns the matching/aggregated rows plus a human-readable summary.
 *
 * Recognizes three aggregation shapes (KQL `summarize`, SPL `stats`, and
 * SQL-style `GROUP BY`) so the results preview is equally useful regardless
 * of which supported language the scenario is being worked in.
 */
export function runQuery(queryText, logRows) {
  if (!queryText || !queryText.trim()) {
    return { rows: [], summary: 'Empty query. Try something like: SecurityEvent | where EventID == 4625' };
  }

  const fieldIndex = buildFieldIndex(logRows);
  const text = queryText.replace(/\n/g, ' ').trim();
  const lower = text.toLowerCase();

  const groupByMatch = lower.match(/\bgroup\s+by\b/);
  const pipeAggMatch = lower.match(/\b(summarize|stats)\b/);

  if (groupByMatch && (!pipeAggMatch || groupByMatch.index < pipeAggMatch.index)) {
    return runSqlStyleAggregation(text, groupByMatch.index, groupByMatch[0].length, logRows, fieldIndex);
  }

  if (pipeAggMatch) {
    return runPipeStyleAggregation(text, pipeAggMatch.index, pipeAggMatch[1], logRows, fieldIndex);
  }

  return runRawFilter(text, logRows, fieldIndex);
}

// ---------------------------------------------------------------------
// Table-name resolution against a centralized table registry (see
// data/sentinel/index.js). Everything below is additive: runQuery() above
// is never modified or called differently, so any caller that already
// passes its own explicit logRows (Investigate.jsx's scenario labs) is
// completely unaffected by anything in this section.
// ---------------------------------------------------------------------

// Strips one or more leading `let Name = value;` statements and returns
// each binding alongside whatever query text remains after them.
function extractLetBindings(text) {
  const bindings = [];
  let rest = text;
  const letRe = /^\s*let\s+([A-Za-z_]\w*)\s*=\s*([^;]+);\s*/i;
  let m = rest.match(letRe);
  while (m) {
    bindings.push({ name: m[1], value: m[2].trim() });
    rest = rest.slice(m[0].length);
    m = rest.match(letRe);
  }
  return { bindings, rest };
}

// Only simple literal bindings (a number, a quoted string, or an ago()/
// datetime() call) get substituted — a let bound to a whole tabular
// sub-expression is out of scope for this simulator, same "honest
// degradation" philosophy as everywhere else in this file: leaving the
// name unresolved falls back to a harmless no-op rather than erroring.
function substituteLetBindings(text, bindings) {
  let out = text;
  for (const { name, value } of bindings) {
    if (/^-?\d+(\.\d+)?$/.test(value) || /^".*"$/.test(value) || /^(ago|datetime)\s*\(/i.test(value)) {
      out = out.replace(new RegExp(`\\b${name}\\b`, 'g'), value);
    }
  }
  return out;
}

function leadingIdentifier(text) {
  const m = String(text).trim().match(/^([A-Za-z_]\w*)/);
  return m ? m[1] : null;
}

function buildTableIndex(tableRegistry) {
  const index = new Map();
  for (const [name, table] of Object.entries(tableRegistry || {})) {
    index.set(name.toLowerCase(), { name, rows: table.rows });
  }
  return index;
}

function resolveTableToken(token, tableIndex) {
  if (!token) return null;
  return tableIndex.get(String(token).toLowerCase()) || null;
}

function availableTableNames(tableIndex) {
  return [...tableIndex.values()].map((v) => v.name).join(', ');
}

// `on $left.Field == $right.Field` (either order) or the shorthand
// `on Field` (same field name on both sides) — the two forms KQL's join
// operator actually supports for a single-key equi-join.
function parseJoinOn(onClause) {
  if (!onClause) return { leftField: null, rightField: null };
  let m = onClause.match(/\$left\.(\w+)\s*==\s*\$right\.(\w+)/i);
  if (m) return { leftField: m[1], rightField: m[2] };
  m = onClause.match(/\$right\.(\w+)\s*==\s*\$left\.(\w+)/i);
  if (m) return { leftField: m[2], rightField: m[1] };
  m = onClause.trim().match(/^([A-Za-z_]\w*)/);
  if (m) return { leftField: m[1], rightField: m[1] };
  return { leftField: null, rightField: null };
}

function mergeJoinedRow(left, right) {
  const out = { ...left };
  for (const [key, value] of Object.entries(right)) {
    out[key in out ? `Right_${key}` : key] = value;
  }
  return out;
}

// A deliberately simple single-key equi-join: inner keeps only matches,
// leftouter keeps every left row (joined where possible), leftanti keeps
// only left rows with no match at all — the three kinds the KQL lessons
// actually teach (leftanti especially, since it's KQL's idiomatic way to
// express "rows with no corresponding event elsewhere," unlike SQL's
// NOT EXISTS/LEFT JOIN...IS NULL).
function joinRows(leftRows, rightRows, kind, leftFieldToken, rightFieldToken) {
  if (!leftFieldToken || !rightFieldToken) {
    // Can't resolve the on-clause: degrade honestly by concatenating
    // rather than erroring or silently returning nothing (same philosophy
    // as the unparseable-clause handling throughout this file).
    return [...leftRows, ...rightRows];
  }

  const leftField = resolveField(leftFieldToken, buildFieldIndex(leftRows));
  const rightField = resolveField(rightFieldToken, buildFieldIndex(rightRows));
  if (!leftField || !rightField) return [...leftRows, ...rightRows];

  const rightByKey = new Map();
  for (const row of rightRows) {
    const key = String(row[rightField]).toLowerCase();
    if (!rightByKey.has(key)) rightByKey.set(key, []);
    rightByKey.get(key).push(row);
  }

  const merged = [];
  for (const left of leftRows) {
    const key = String(left[leftField]).toLowerCase();
    const matches = rightByKey.get(key) || [];
    if (matches.length > 0) {
      if (kind !== 'leftanti') {
        for (const right of matches) merged.push(mergeJoinedRow(left, right));
      }
    } else if (kind === 'leftouter' || kind === 'leftanti') {
      merged.push({ ...left });
    }
  }
  return merged;
}

/**
 * Resolves the table name(s) referenced in queryText against tableRegistry
 * (a { TableName: { schema, rows } } map — see data/sentinel/index.js),
 * then runs the query through runQuery() against whichever row set that
 * resolves to. Handles three shapes on top of the plain single-table case:
 *
 *  - `union Table1, Table2 | ...`: concatenates every resolvable table's
 *    rows and hands the combined array to runQuery unchanged.
 *  - `Table1 | join [kind=inner|leftouter|leftanti] (Table2 | ...) on ...`:
 *    resolves both tables, performs a lightweight single-key equi-join
 *    (see joinRows), and hands the merged rows to runQuery unchanged.
 *  - anything else: resolves the leading table name and hands its rows to
 *    runQuery unchanged.
 *
 * Returns the same { rows, summary } shape as runQuery, plus
 * `resolvedTables: string[]` naming which centralized table(s) were used.
 */
export function runQueryAgainstTables(queryText, tableRegistry) {
  if (!queryText || !queryText.trim()) {
    return { rows: [], summary: 'Empty query. Try something like: SecurityEvent | where EventID == 4625', resolvedTables: [] };
  }

  const tableIndex = buildTableIndex(tableRegistry);
  const rawText = queryText.replace(/\n/g, ' ').trim();

  // `let Name = value;` bindings are a real KQL feature for naming
  // building blocks in a big query, but this simulator doesn't evaluate
  // arbitrary expressions — it only strips leading let statements (so
  // "let" itself is never mistaken for a table name below) and, for
  // simple literal values (numbers, quoted strings, ago()/datetime()
  // calls), substitutes the name for its value everywhere else in the
  // query text, so a later `where Count > Threshold` behaves like the
  // real thing instead of silently no-op'ing on an unresolvable field.
  const { bindings, rest } = extractLetBindings(rawText);
  const text = bindings.length > 0 ? substituteLetBindings(rest, bindings).trim() : rawText;

  // `union` is a leading operator (not preceded by a table name), so it's
  // checked before the primary-table resolution below.
  if (/^\s*union\b/i.test(text)) {
    const clauseMatch = text.match(/^\s*union\b\s+(.+?)(?:\||$)/i);
    const tokens = clauseMatch ? clauseMatch[1].split(',').map((s) => leadingIdentifier(s)).filter(Boolean) : [];
    const resolved = tokens.map((t) => resolveTableToken(t, tableIndex)).filter(Boolean);
    if (resolved.length > 0) {
      const combined = resolved.flatMap((r) => r.rows);
      return { ...runQuery(text, combined), resolvedTables: resolved.map((r) => r.name) };
    }
    return { rows: [], summary: `Couldn't resolve any table names after "union". Available tables: ${availableTableNames(tableIndex)}`, resolvedTables: [] };
  }

  const primaryToken = leadingIdentifier(text);
  const primary = resolveTableToken(primaryToken, tableIndex);
  if (!primary) {
    return {
      rows: [],
      summary: `Unrecognized table "${primaryToken || ''}". Available tables: ${availableTableNames(tableIndex)}`,
      resolvedTables: [],
    };
  }

  const joinMatch = text.match(/\bjoin\b(?:\s+kind\s*=\s*(\w+))?\s*\(?\s*([A-Za-z_]\w*)/i);
  if (joinMatch) {
    const kind = (joinMatch[1] || 'inner').toLowerCase();
    const right = resolveTableToken(joinMatch[2], tableIndex);
    if (right) {
      const onMatch = text.match(/\bon\b\s+([^|)]+)/i);
      const { leftField, rightField } = parseJoinOn(onMatch ? onMatch[1] : '');
      const merged = joinRows(primary.rows, right.rows, kind, leftField, rightField);
      // The `join ... (RightTable ...) on $left.F == $right.F` clause has
      // already done its job (the merge above) — it must be excised before
      // going into runQuery, or its `on` clause gets misread as an
      // ordinary `field == value` filter condition by extractConditions
      // and wrongly filters the merged rows down further.
      const joinClauseEnd = onMatch ? onMatch.index + onMatch[0].length : text.length;
      const cleanedText = (text.slice(0, joinMatch.index) + ' ' + text.slice(joinClauseEnd)).trim() || primary.name;
      return { ...runQuery(cleanedText, merged), resolvedTables: [primary.name, right.name] };
    }
  }

  return { ...runQuery(text, primary.rows), resolvedTables: [primary.name] };
}
