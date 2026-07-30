import { tableRef } from '../tableRef.js';

export default {
  id: 'arg-max-min',
  title: '9. arg_max() & arg_min() — "Give Me the Whole Row"',
  estimated_minutes: 15,
  table: tableRef('SigninLogs'),
  steps: [
    {
      title: 'count() and dcount() answer "how many." arg_max() answers "which one."',
      explanation:
        'Every aggregate you\'ve used so far collapses a group down to a single number. arg_max() and arg_min() are different — they pick out one WHOLE ROW from the group (the one with the highest, or lowest, value of some column) and return every column from it. The most common real use: "for each account, show me their most recent sign-in" — one representative row per entity, not just a count.',
      syntax: 'summarize arg_max(SortColumn, *) by GroupColumn',
      example_query: 'SigninLogs\n| summarize arg_max(TimeGenerated, *) by UserPrincipalName',
      example_note: 'One row per user — specifically, whichever of their sign-in rows has the latest (max) TimeGenerated. The * means "bring along every column from that winning row," not just TimeGenerated.',
    },
    {
      title: 'arg_min() is the mirror image: earliest/lowest instead of latest/highest',
      explanation:
        'Swap arg_max for arg_min and you get the row with the SMALLEST value of the sort column per group — "the first time we ever saw this," rather than "the most recent." First-seen vs. last-seen is a distinction that comes up constantly in real triage: a brand-new device or account appearing for the first time is a very different signal than one that\'s simply active right now.',
      syntax: 'summarize arg_min(SortColumn, *) by GroupColumn',
      example_query: 'SigninLogs\n| summarize arg_min(TimeGenerated, *) by UserPrincipalName',
      example_note: 'One row per user — this time their EARLIEST sign-in in the dataset, useful for answering "when did we first see this account active."',
    },
    {
      title: 'You don\'t have to bring back every column',
      explanation:
        'Instead of *, you can name specific columns to carry over from the winning row — useful when the full row has more columns than you want cluttering the result.',
      syntax: 'summarize arg_max(SortColumn, ColumnA, ColumnB) by GroupColumn',
      example_query: 'SigninLogs\n| summarize arg_max(TimeGenerated, IPAddress, CountryOrRegion) by UserPrincipalName',
      example_note: 'One row per user with just their most recent IPAddress and CountryOrRegion — a lean version of the same "latest per entity" idea.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'For each user in SigninLogs, find their single most recent sign-in row (bring back every column).',
      hint: 'arg_max(TimeGenerated, *) by UserPrincipalName.',
      solution: 'SigninLogs\n| summarize arg_max(TimeGenerated, *) by UserPrincipalName',
      solutionExplanation:
        'This is the standard "latest activity per entity" query — one row per user, each one being their single most recent sign-in, with every column intact.',
      checks: [
        { label: 'References SigninLogs', test: (q) => q.includes('signinlogs') },
        { label: 'Uses arg_max on TimeGenerated', test: (q) => /arg_max\s*\(\s*timegenerated/.test(q) },
        { label: 'Groups by UserPrincipalName', test: (q) => /\bby\b/.test(q) && q.includes('userprincipalname') },
      ],
    },
    {
      id: 'ex2',
      prompt: 'For each user in SigninLogs, find their EARLIEST sign-in row instead — the first time each account was ever seen.',
      hint: 'Same shape as ex1, but arg_min instead of arg_max.',
      solution: 'SigninLogs\n| summarize arg_min(TimeGenerated, *) by UserPrincipalName',
      solutionExplanation:
        'arg_min flips the direction — instead of "most recent," this surfaces each account\'s very first sign-in, the shape you\'d use to answer "when did we first see this identity active."',
      checks: [
        { label: 'References SigninLogs', test: (q) => q.includes('signinlogs') },
        { label: 'Uses arg_min on TimeGenerated', test: (q) => /arg_min\s*\(\s*timegenerated/.test(q) },
        { label: 'Groups by UserPrincipalName', test: (q) => /\bby\b/.test(q) && q.includes('userprincipalname') },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'For each user, find their most recent sign-in but bring back only IPAddress and CountryOrRegion instead of every column.',
      hint: 'Name the specific columns instead of using *.',
      solution: 'SigninLogs\n| summarize arg_max(TimeGenerated, IPAddress, CountryOrRegion) by UserPrincipalName',
      solutionExplanation:
        'Naming columns instead of * keeps the result lean — useful once you know exactly which two or three fields from the winning row you actually need.',
      checks: [
        { label: 'Uses arg_max on TimeGenerated', test: (q) => /arg_max\s*\(\s*timegenerated/.test(q) },
        { label: 'Names IPAddress and CountryOrRegion instead of *', test: (q) => q.includes('ipaddress') && q.includes('countryorregion') && !q.includes('*') },
        { label: 'Groups by UserPrincipalName', test: (q) => /\bby\b/.test(q) && q.includes('userprincipalname') },
      ],
    },
  ],
};
