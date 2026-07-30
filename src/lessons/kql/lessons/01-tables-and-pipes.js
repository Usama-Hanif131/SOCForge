import { tableRef } from '../tableRef.js';

export default {
  id: 'tables-and-pipes',
  title: '1. Tables & the Pipe Model',
  estimated_minutes: 12,
  table: tableRef('SecurityEvent'),
  steps: [
    {
      title: 'A table is just rows and columns you didn\'t have to load',
      explanation:
        'In Microsoft Sentinel, a "table" like SecurityEvent isn\'t a file you open — it\'s a continuously growing stream of events the platform has already ingested and indexed for you. Every row is one event (one logon, one process start, one sign-in); every column is one property of that event. Your job as an analyst is never to create this data, only to ask questions of it.',
      syntax: 'TableName',
      example_query: 'SecurityEvent',
      example_note:
        'This alone is a complete, valid KQL query. There\'s no SELECT, no FROM — the table name by itself returns every row currently available in it. Real analysts run exactly this, alone, all the time: it\'s the fastest way to see what a table actually looks like before you commit to a filter.',
    },
    {
      title: 'The pipe ( | ) feeds rows forward, one stage at a time',
      explanation:
        'Everything after the table name is a chain of stages joined by |. Read it top-to-bottom, left-to-right: each stage receives the rows the previous stage produced, and passes its own output to the next one. This is the single most important mental model in KQL — if you can picture "rows flowing down through a funnel, getting narrower or reshaped at each stage," the rest of the language is just learning what each stage does.',
      syntax: 'TableName\n| stage1\n| stage2\n| stage3',
      example_query: 'SecurityEvent\n| where EventID == 4625',
      example_note:
        'Only one stage here — "keep rows where EventID equals 4625" — but the shape (table, then a pipe, then an operator) is exactly what every KQL query you\'ll ever write looks like, no matter how long it gets.',
    },
    {
      title: 'Order matters — and it can\'t go backwards',
      explanation:
        'Because each stage only sees what the previous stage handed it, a later stage can\'t "see" a column an earlier stage already dropped, and an earlier stage has no idea what a later stage is about to do. This is different from SQL, where clauses in a single SELECT are logically evaluated in a fixed order regardless of how you type them. In KQL, the order you write stages in is the order they actually run in.',
      syntax: 'TableName\n| where ...\n| where ... (a second, independent narrowing)',
      example_query: 'SecurityEvent\n| where EventID == 4625\n| where IpAddress == "203.0.113.55"',
      example_note:
        'Two where stages chained back-to-back both have to hold true — KQL doesn\'t need a special AND keyword between separate pipe stages the way a single where clause does between conditions. Each new | where is just another funnel stage.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Write a query that returns the entire SecurityEvent table — nothing else, no filtering.',
      hint: 'A table name, by itself, is already a complete query.',
      solution: 'SecurityEvent',
      solutionExplanation:
        'No pipe, no operator needed. This is the query every real investigation quietly starts with in your head, even if you don\'t run it that way — "what does this table even contain?"',
      checks: [
        { label: 'References the SecurityEvent table', test: (q) => q.trim().replace(/\s+/g, '') === 'securityevent' },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Now do the same for the SigninLogs table — the whole table, no filtering.',
      hint: 'Same idea as ex1, different table name.',
      solution: 'SigninLogs',
      solutionExplanation:
        'SigninLogs and SecurityEvent are structured completely differently (cloud sign-ins vs. on-prem Windows events), but the "bare table name is a query" rule applies identically to every table in Sentinel.',
      checks: [
        { label: 'References the SigninLogs table', test: (q) => q.trim().replace(/\s+/g, '') === 'signinlogs' },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'Take SecurityEvent and add exactly one pipe stage that keeps only successful logon events (EventID 4624) — to prove the pipe feeds forward, not the other way around.',
      hint: 'TableName | where Column == value — one pipe, one where.',
      solution: 'SecurityEvent\n| where EventID == 4624',
      solutionExplanation:
        'The table comes first because it\'s the source of rows; where comes second because it needs rows to filter. Writing it in the other order isn\'t just bad style in KQL — it\'s not valid syntax, because where has nothing to operate on yet.',
      checks: [
        { label: 'References the SecurityEvent table', test: (q) => q.includes('securityevent') },
        { label: 'Uses a pipe into where', test: (q) => q.includes('|') && q.includes('where') },
        { label: 'Filters on EventID 4624', test: (q) => q.includes('eventid') && q.includes('4624') },
      ],
    },
    {
      id: 'ex4',
      prompt:
        'Chain a second pipe stage onto your ex3 query that further narrows the result to only events on Computer "DC01.corp.local" — two independent stages, each narrowing what came before.',
      hint: 'Add another | where after the first one; you don\'t need an AND keyword between separate pipe stages.',
      solution: 'SecurityEvent\n| where EventID == 4624\n| where Computer == "DC01.corp.local"',
      solutionExplanation:
        'Each | where is its own funnel stage — the second one only ever sees the rows the first one already let through. This chaining habit is how real analysts build up a big query gradually, checking the result after every single stage rather than writing the whole thing blind.',
      checks: [
        { label: 'Filters on EventID 4624', test: (q) => q.includes('4624') },
        { label: 'Chains a second pipe stage', test: (q) => (q.match(/\|/g) || []).length >= 2 },
        { label: 'Filters on Computer == DC01.corp.local', test: (q) => q.includes('computer') && q.includes('dc01') },
      ],
    },
  ],
};
