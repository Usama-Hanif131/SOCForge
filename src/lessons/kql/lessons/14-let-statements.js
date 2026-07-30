import { tableRef } from '../tableRef.js';

export default {
  id: 'let-statements',
  title: '14. let — Naming the Building Blocks of a Big Query',
  estimated_minutes: 12,
  table: tableRef('SigninLogs'),
  steps: [
    {
      title: 'let names a value so you can reuse and explain it',
      explanation:
        'let Name = value; declares a named value before your main query starts. On its own it doesn\'t change what the query returns — it changes how readable and maintainable the query is. Once a query has more than one or two magic numbers or thresholds buried in where clauses, naming them with let turns "why is this 4?" into "oh, SprayThreshold — that\'s the fan-out cutoff, that makes sense."',
      syntax: 'let Name = value;\nTableName | where Column > Name',
      example_query: 'let SprayThreshold = 4;\nSigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > SprayThreshold',
      example_note:
        'Functionally identical to hardcoding 4 directly, but now the threshold has a name that documents what it means — and if you need to tune it, there\'s exactly one place to change.',
    },
    {
      title: 'This is how real, large hunting queries actually get built',
      explanation:
        'As queries grow to combine multiple tables, multiple thresholds, and multiple stages, a wall of unlabeled literals becomes unreadable and easy to get subtly wrong. Real Sentinel analytic rules and hunting queries lean on let heavily — for thresholds, for time windows (let Lookback = 7d;), and for readability far more than for any performance reason.',
      syntax: 'let Threshold = 5;\nlet Lookback = 7d;\nTableName | where TimeGenerated > ago(Lookback) | where SomeCount > Threshold',
      example_query: 'let Lookback = 7d;\nSigninLogs\n| where TimeGenerated > ago(Lookback)\n| where ResultType != 0',
      example_note: 'Two concerns — "how far back" and "what counts as a failure" — are now each named and separated from the filtering logic itself.',
    },
    {
      title: 'Multiple let statements stack, one per line',
      explanation:
        'You can declare as many let statements as you need before the main query begins; each is available to every stage that follows. This is the habit that makes a 10-stage query still readable six months later.',
      syntax: 'let A = ...;\nlet B = ...;\nTableName | ...',
      example_query: 'let SprayThreshold = 4;\nlet Lookback = 7d;\nSigninLogs\n| where TimeGenerated > ago(Lookback)\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > SprayThreshold',
      example_note: 'Every named value from both let statements is available throughout the whole pipeline that follows — this is the full password-spray detection, self-documenting.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt:
        'Rewrite the password-spray detection using a named let SprayThreshold = 4 instead of a bare 4 in the where clause.',
      hint: 'let Name = value; goes on its own line before the table name.',
      solution: 'let SprayThreshold = 4;\nSigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > SprayThreshold',
      solutionExplanation: 'Same detection logic as the dcount lesson, but the threshold now has a name that documents its purpose instead of being an unexplained 4.',
      checks: [
        { label: 'Declares a let binding', test: (q) => /\blet\s+\w+\s*=/.test(q) },
        { label: 'Uses dcount() grouped by IPAddress', test: (q) => /dcount\s*\(/.test(q) && q.includes('ipaddress') },
        { label: 'Filters the aggregated result using the named threshold', test: (q) => /where\s+\w+\s*>\s*\w+/.test(q) },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'Add a second let, Lookback = 7d, and use it in an ago(Lookback) filter on TimeGenerated, alongside the SprayThreshold from ex1.',
      hint: 'Two let statements, each on its own line, both usable throughout the rest of the query.',
      solution: 'let SprayThreshold = 4;\nlet Lookback = 7d;\nSigninLogs\n| where TimeGenerated > ago(Lookback)\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > SprayThreshold',
      solutionExplanation:
        'Two independent concerns — the time window and the detection threshold — are each named once at the top, instead of being buried as unexplained literals deep in the pipeline.',
      checks: [
        { label: 'Declares two let bindings', test: (q) => (q.match(/\blet\s+\w+\s*=/g) || []).length >= 2 },
        { label: 'Uses ago() with the Lookback binding', test: (q) => /ago\s*\(\s*lookback\s*\)/.test(q) },
        { label: 'Still uses dcount() by IPAddress with the threshold check', test: (q) => /dcount\s*\(/.test(q) && q.includes('ipaddress') },
      ],
    },
  ],
};
