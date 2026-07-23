// Grading engine.
//
// Grades a submitted query against scenario.expected_detection. This is a
// checklist-based approach (not exact-match), matching the "Good detection /
// You missed: X" feedback pattern from the product design: we tell the user
// which required fields/logic elements were present in their query and which
// were missing, so they can iterate rather than being told simply pass/fail.

const NUMERIC_THRESHOLD_RE = /[<>]=?\s*\d/;

function normalizeToken(s) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// The same field carries a different literal name depending on which query
// language/schema the student is writing in (KQL's EventID vs. Splunk's
// EventCode, IpAddress vs. SourceIP, ...). required_fields checks are plain
// substring checks against the raw query text, so without this a perfectly
// correct SPL or SolarWinds-SQL query would fail a check written with only
// the KQL field name in mind.
const FIELD_NAME_ALIASES = {
  eventid: ['eventid', 'eventcode', 'event_id'],
  ipaddress: ['ipaddress', 'sourceip', 'src_ip', 'clientip'],
  sourceip: ['ipaddress', 'sourceip', 'src_ip', 'clientip'],
  targetusername: ['targetusername', 'user', 'username', 'account'],
  urldomain: ['urldomain', 'url_domain'],
  sender: ['sender', 'senderfromaddress', 'src_user'],
  recipient: ['recipient', 'recipientemailaddress'],
  attachmenthash: ['attachmenthash', 'sha256', 'file_hash'],
};

function fieldAliases(fieldName) {
  const key = normalizeToken(fieldName);
  return FIELD_NAME_ALIASES[key] || [key];
}

// Looks for a `by <field, field, ...>` clause (summarize/stats/group by all
// share this shape) and checks whether any of the given field aliases
// appears in it — rather than requiring one hardcoded literal field name, so
// a query correctly grouping by an equally-valid synonym field isn't marked
// wrong just for phrasing it differently than the reference query did.
function hasGroupByField(text, aliases) {
  const match = text.match(/\bby\s+([a-z0-9_.,\s()=]+)/i);
  if (!match) return false;
  const byClause = normalizeToken(match[1]);
  return aliases.some((alias) => byClause.includes(normalizeToken(alias)));
}

const LOGIC_CHECKS = {
  filter_failed_logons: (text) => text.includes('4625'),
  filter_service_ticket_requests: (text) => text.includes('4769'),
  filter_rc4_encryption: (text) => text.includes('0x17') || text.includes('rc4'),
  flag_decommissioned_host_activity: (text) =>
    text.includes('decom') || text.includes('10.10.10.77') || text.includes('ws-decom'),

  // Detection Builder: PowerShell encoded-command execution.
  filter_powershell_process: (text) => text.includes('powershell'),
  filter_encoded_flag: (text) => text.includes('-enc') || text.includes('encodedcommand'),

  // Detection Builder: Pass-the-Hash.
  filter_ntlm_logon: (text) => text.includes('4624') && text.includes('ntlm'),

  group_by_source_ip: (text) => hasGroupByField(text, ['sourceip', 'ipaddress', 'ip']),
  group_by_requesting_host_or_user: (text) =>
    hasGroupByField(text, ['ipaddress', 'sourceip', 'targetusername', 'host', 'requestinghost']),

  // Same shape as distinct_user_threshold but named neutrally for logic
  // checks that aren't specifically about counting distinct users (e.g.
  // distinct hosts touched by one account).
  distinct_count_threshold: (text) =>
    /(dcount|distinct|dc)\s*\(/.test(text) || (text.includes('count') && NUMERIC_THRESHOLD_RE.test(text)),

  // Any distinct-count function — KQL's dcount(), SPL's dc(), or SQL's
  // COUNT(DISTINCT ...) — or a plain count paired with a threshold, not tied
  // to one specific field name or language's function name.
  distinct_user_threshold: (text) =>
    /(dcount|distinct|dc)\s*\(/.test(text) || (text.includes('count') && NUMERIC_THRESHOLD_RE.test(text)),

  // Previously required the literal substring "> 5" and the exact shape
  // "count()" — meaning a different (equally valid) threshold, or SPL's bare
  // "count"/SQL's "COUNT(*)" instead of KQL's "count()", would fail this
  // check. Now just checks for the word "count" plus some numeric threshold.
  abnormal_volume_threshold: (text) => /\bcount\b/.test(text) && NUMERIC_THRESHOLD_RE.test(text),

  // Same fix as above: required the literal "8h" before; now accepts any
  // numeric threshold on the ticket-lifetime field, with or without a time
  // unit suffix.
  abnormal_ticket_lifetime: (text) =>
    text.includes('ticketlifetime') &&
    (NUMERIC_THRESHOLD_RE.test(text) || /\d+\s*(h|hr|hour|hours|d|day|days|y|yr|year|years)\b/.test(text)),

  // KQL expresses "no matching TGT request" via join kind=leftanti; SPL
  // idiomatically negates a subsearch (NOT [search ...]); SQL uses
  // NOT EXISTS (or a LEFT JOIN ... IS NULL). Accept any of these shapes.
  correlate_missing_tgt_request: (text) =>
    text.includes('4768') &&
    (text.includes('leftanti') ||
      text.includes('not in') ||
      text.includes('!in') ||
      text.includes('missing') ||
      text.includes('except') ||
      text.includes('not exists') ||
      text.includes('not [') ||
      text.includes('is null')),

  // AD brute force: single-account credential guessing, distinct from spray
  // (which groups by source IP instead — see group_by_source_ip above).
  group_by_target_user: (text) => hasGroupByField(text, ['targetusername', 'user', 'username', 'account']),

  // Email phishing: bulk suspicious-link campaign detection.
  filter_suspicious_url_domain: (text) => text.includes('urldomain') || text.includes('domain'),
  group_by_sender_domain: (text) => hasGroupByField(text, ['sender', 'senderdomain', 'urldomain', 'domain']),
  bulk_recipient_threshold: (text) =>
    /(dcount|distinct|dc)\s*\(/.test(text) || (text.includes('count') && NUMERIC_THRESHOLD_RE.test(text)),

  // Email phishing (malicious attachment): pivot on the attachment hash
  // rather than sender/subject, which vary — same real Emotet loader hash
  // used across all three platform-authentic log tables for this scenario.
  filter_by_attachment_hash: (text) =>
    text.includes('221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f'),
  group_by_campaign: (text) =>
    hasGroupByField(text, ['sender', 'senderfromaddress', 'src_user', 'sha256', 'filehash', 'attachmenthash']),
};

// CTF-style flag check for scenarios that embed a discoverable flag string in
// their log data (see scenario.flag). Exact match after trimming surrounding
// whitespace — flags are meant to be copy-pasted out of a log row, not
// guessed, so case-insensitivity would just mask genuine typos.
export function checkFlag(submitted, scenario) {
  if (!scenario.flag) return true;
  return (submitted || '').trim() === scenario.flag;
}

function normalize(text) {
  return (text || '').toLowerCase();
}

export function gradeQuery(queryText, scenario) {
  const normalized = normalize(queryText);
  const expected = scenario.expected_detection;

  const fieldResults = (expected.required_fields || []).map((fieldSpec) => {
    // fieldSpec looks like "EventID:4769" or just "TargetUserName"
    const [fieldName, fieldValue] = fieldSpec.split(':');
    const nameHit = fieldAliases(fieldName).some((alias) => normalized.includes(alias));
    const valueHit = fieldValue ? normalized.includes(fieldValue.toLowerCase()) : true;
    return {
      key: fieldSpec,
      label: fieldSpec,
      found: nameHit && valueHit,
    };
  });

  const logicResults = (expected.required_logic || []).map((logicKey) => {
    const check = LOGIC_CHECKS[logicKey];
    const found = check ? check(normalized) : false;
    return {
      key: logicKey,
      label: logicKey.replace(/_/g, ' '),
      found,
    };
  });

  const allChecks = [...fieldResults, ...logicResults];
  const foundCount = allChecks.filter((c) => c.found).length;
  const total = allChecks.length || 1;
  const score = Math.round((foundCount / total) * 100);

  let verdict = 'needs-work';
  if (score === 100) verdict = 'detected';
  else if (score >= 60) verdict = 'partial';

  return {
    score,
    verdict, // 'detected' | 'partial' | 'needs-work'
    fieldResults,
    logicResults,
    missing: allChecks.filter((c) => !c.found).map((c) => c.label),
    referenceQuery: expected.reference_query,
  };
}
