import { tableRef } from '../tableRef.js';

export default {
  id: 'sort-top-take',
  title: '4. Ordering & Limiting: sort by, top, take',
  estimated_minutes: 12,
  table: tableRef('DeviceFileEvents'),
  steps: [
    {
      title: 'sort by: control the order rows come back in',
      explanation:
        'Rows don\'t arrive in any guaranteed order by default. sort by (order by is an accepted alias) puts them in an explicit order — desc for descending (newest/highest first), asc for ascending. For time-based investigation, sorting by TimeGenerated desc is one of the most common single stages in any real hunting query, because "what happened most recently" is usually the first question.',
      syntax: 'TableName | sort by Column desc',
      example_query: 'DeviceFileEvents\n| sort by Timestamp desc',
      example_note: 'Newest file events first — the natural reading order when you\'re trying to reconstruct "what just happened."',
    },
    {
      title: 'take: grab N rows, no ordering guarantee',
      explanation:
        'take (limit is an accepted alias) returns some N rows and stops — but without a sort before it, which N rows you get isn\'t something to rely on. Use take when you just want a quick sample to eyeball a table\'s shape, not when you need "the top N by some measure."',
      syntax: 'TableName | take N',
      example_query: 'DeviceFileEvents\n| take 5',
      example_note: 'Five rows, useful for a first glance — but don\'t read anything into which five you got.',
    },
    {
      title: 'top: sort and limit in one step',
      explanation:
        'top N by Column desc is exactly equivalent to sort by Column desc | take N, but as a single operator it\'s the idiomatic way real analysts write "give me the N highest/lowest by this measure" — especially after a summarize, where you want the top 10 offending IPs or top 5 busiest hosts rather than every single group.',
      syntax: 'TableName | top N by Column desc',
      example_query: 'DeviceFileEvents\n| top 5 by Timestamp desc',
      example_note: 'The five most recent file events — same result as sort by Timestamp desc | take 5, in one stage.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Return DeviceFileEvents sorted by Timestamp, most recent first.',
      hint: 'sort by Column desc.',
      solution: 'DeviceFileEvents\n| sort by Timestamp desc',
      solutionExplanation: 'desc means newest/highest first — this is the default reading order for almost any timeline-reconstruction query.',
      checks: [
        { label: 'Uses sort by (or order by)', test: (q) => /\b(sort|order)\s+by\b/.test(q) },
        { label: 'Sorts on Timestamp descending', test: (q) => q.includes('timestamp') && q.includes('desc') },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Return just 5 rows from DeviceFileEvents using take.',
      hint: 'TableName | take N.',
      solution: 'DeviceFileEvents\n| take 5',
      solutionExplanation: 'A quick sample — good for a first look at a table\'s shape, but remember: without a sort first, which 5 rows you get isn\'t something to depend on.',
      checks: [
        { label: 'Uses take (or limit)', test: (q) => /\b(take|limit)\b/.test(q) },
        { label: 'Limits to 5', test: (q) => q.includes('5') },
      ],
    },
    {
      id: 'ex3',
      prompt: 'Using top, return the 3 most recent DeviceFileEvents rows by Timestamp in one stage.',
      hint: 'top N by Column desc — combines sorting and limiting.',
      solution: 'DeviceFileEvents\n| top 3 by Timestamp desc',
      solutionExplanation: 'Equivalent to sort by Timestamp desc | take 3, but written as the single operator real analysts reach for when they specifically want "the top N by some measure."',
      checks: [
        { label: 'Uses top ... by', test: (q) => /\btop\b/.test(q) && /\bby\b/.test(q) },
        { label: 'Sorts on Timestamp descending', test: (q) => q.includes('timestamp') && q.includes('desc') },
        { label: 'Limits to 3', test: (q) => q.includes('3') },
      ],
    },
  ],
};
