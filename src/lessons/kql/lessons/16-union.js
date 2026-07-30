import { tableRef } from '../tableRef.js';

export default {
  id: 'union',
  title: '16. union — Searching Multiple Tables at Once',
  estimated_minutes: 15,
  tables: [tableRef('SecurityEvent'), tableRef('SigninLogs')],
  steps: [
    {
      title: 'union stacks rows from multiple tables into one result',
      explanation:
        'Unlike join, which MATCHES rows across tables on a shared column, union simply concatenates rows from two or more tables into a single combined set — no matching, no merging, just "all of these plus all of those." Use it when you\'re asking the same question across tables that represent related activity from different sources, rather than trying to correlate two different kinds of entity.',
      syntax: 'union Table1, Table2\n| where ...',
      example_query: 'union SecurityEvent, SigninLogs\n| where TimeGenerated > ago(1d)',
      example_note:
        'Both tables genuinely share a column called TimeGenerated, spelled identically — so a time filter here applies cleanly across every row from both sources at once.',
    },
    {
      title: 'The trap: "the same concept" isn\'t always "the same column name"',
      explanation:
        'SecurityEvent identifies an account with TargetUserName; SigninLogs uses UserPrincipalName. They mean roughly the same thing, but they are NOT the same column — filtering with just where TargetUserName == "..." after a union will only ever match SecurityEvent\'s rows, silently excluding every SigninLogs row (which simply has no TargetUserName column at all). This is one of the most common real union mistakes: assuming union auto-unifies "equivalent" columns across tables. It doesn\'t — you have to account for each table\'s own naming.',
      syntax: 'union Table1, Table2\n| where Table1Column == value',
      example_query: 'union SecurityEvent, SigninLogs\n| where TargetUserName == "r.chen"',
      example_note:
        'This silently only searches SecurityEvent — every SigninLogs row lacks a TargetUserName column entirely, so none of them can ever satisfy this condition, even ones that genuinely involve r.chen.',
    },
    {
      title: 'The fix: or across each table\'s own column name for the same concept',
      explanation:
        'To genuinely search "this account, wherever it shows up," check every table\'s own name for that concept, joined with or. This is more typing, but it\'s honest about what\'s actually being compared — and it\'s exactly the habit real analysts build once they\'ve been burned by the silent-exclusion trap above.',
      syntax: 'union Table1, Table2\n| where Table1Column == value or Table2Column has value',
      example_query: 'union SecurityEvent, SigninLogs\n| where TargetUserName == "r.chen" or UserPrincipalName has "r.chen"',
      example_note:
        'Now rows from BOTH tables can match — SecurityEvent rows via their TargetUserName, SigninLogs rows via their UserPrincipalName (which stores the full UPN, so has rather than == is needed there).',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Search both SecurityEvent and SigninLogs at once for any activity generated within the last 24 hours.',
      hint: 'TimeGenerated is spelled identically in both tables, so a single condition covers both.',
      solution: 'union SecurityEvent, SigninLogs\n| where TimeGenerated > ago(1d)',
      solutionExplanation: 'Since both tables share this exact column name, the filter applies cleanly across every row from either source — no column-name gymnastics needed here.',
      checks: [
        { label: 'Uses union with both tables', test: (q) => /\bunion\b/.test(q) && q.includes('securityevent') && q.includes('signinlogs') },
        { label: 'Filters TimeGenerated with ago()', test: (q) => q.includes('timegenerated') && /ago\s*\(/.test(q) },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'Search both SecurityEvent and SigninLogs for any activity involving "r.chen" — remembering that SecurityEvent calls the account TargetUserName while SigninLogs calls it UserPrincipalName, so you\'ll need to check both.',
      hint: 'where TargetUserName == "r.chen" or UserPrincipalName has "r.chen" — two conditions, one per table\'s own naming.',
      solution: 'union SecurityEvent, SigninLogs\n| where TargetUserName == "r.chen" or UserPrincipalName has "r.chen"',
      solutionExplanation:
        'Checking only TargetUserName would silently miss every SigninLogs row — this account genuinely shows up in both tables, but under two different column names, so both need to be checked explicitly.',
      checks: [
        { label: 'Uses union with both tables', test: (q) => /\bunion\b/.test(q) && q.includes('securityevent') && q.includes('signinlogs') },
        { label: 'Checks TargetUserName for r.chen', test: (q) => q.includes('targetusername') && q.includes('r.chen') },
        { label: 'Also checks UserPrincipalName for r.chen', test: (q) => q.includes('userprincipalname') && q.includes('r.chen') },
        { label: 'Combines both checks with or', test: (q) => /\bor\b/.test(q) },
      ],
    },
  ],
};
