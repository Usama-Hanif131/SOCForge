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
  ['ipaddress', 'sourceip', 'ip', 'clientip', 'ipaddr'],
  ['targetusername', 'targetuser', 'username', 'user', 'account'],
  ['sourcehost', 'requestinghost', 'host', 'hostname', 'computer'],
  ['ticketlifetime', 'ticketlifetimehours', 'lifetime'],
  ['ticketencryptiontype', 'encryptiontype', 'encryption'],
  ['servicename', 'service'],
  ['eventid', 'eventcode', 'event'],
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
function parseAggregations(clauseText, { allowBareNames = false } = {}) {
  const tokens = clauseText.split(',').map((t) => t.trim()).filter(Boolean);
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

function runAggregation(rows, fieldIndex, aggClause, groupByClause, aggOptions) {
  const groupFields = groupByClause
    .split(',')
    .map((token) => resolveField(token.trim(), fieldIndex))
    .filter(Boolean);

  if (groupFields.length === 0) return null;

  const aggregations = parseAggregations(aggClause, aggOptions);
  const groups = new Map();
  for (const row of rows) {
    const key = groupFields.map((f) => row[f]).join(' ');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }

  return Array.from(groups.values()).map((groupRows) => {
    const out = {};
    groupFields.forEach((f) => {
      out[f] = groupRows[0][f];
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
