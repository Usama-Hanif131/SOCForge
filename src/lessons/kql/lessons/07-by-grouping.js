import { tableRef } from '../tableRef.js';

export default {
  id: 'by-grouping',
  title: '7. by — Grouping Into Multiple Rows',
  estimated_minutes: 15,
  table: tableRef('EmailEvents'),
  steps: [
    {
      title: 'by turns "one number" into "one number per group"',
      explanation:
        'Add by Column to a summarize and instead of collapsing to a single row, KQL buckets rows into one group per distinct value of that column, then runs the aggregate separately within each bucket. This is the difference between "how many emails total" (previous lesson) and "how many emails per sender" — the second question is almost always the more useful one in an investigation, because it\'s comparative: it lets one sender\'s volume stand out against everyone else\'s.',
      syntax: 'summarize Alias = aggregate(...) by GroupColumn',
      example_query: 'EmailEvents\n| summarize EmailCount = count() by SenderFromAddress',
      example_note: 'One row per distinct sender, each with its own count — instantly comparable, instead of one flat total that hides who\'s actually sending the most.',
    },
    {
      title: 'Group by more than one column for finer buckets',
      explanation:
        'Listing multiple columns after by creates one group per unique COMBINATION of those columns\' values — not one group per column. This is how you answer questions with more than one dimension, like "how many emails did this specific sender send to this specific recipient."',
      syntax: 'summarize Alias = aggregate(...) by ColumnA, ColumnB',
      example_query: 'EmailEvents\n| summarize EmailCount = count() by SenderFromAddress, RecipientEmailAddress',
      example_note: 'One row per unique (sender, recipient) pair — finer-grained than grouping by sender alone.',
    },
    {
      title: 'Grouping is the setup; the interesting part is what stands out',
      explanation:
        'A group-by on its own just reshapes data — it doesn\'t flag anything as suspicious by itself. The actual detection logic almost always comes from what you do to the grouped result next: sorting it (top N by count desc), or filtering it (a later lesson covers exactly this — piping a summarize into another where). Grouping is the lens; a follow-up stage is what you look through it for.',
      syntax: 'summarize ... by ... | sort by ... desc',
      example_query: 'EmailEvents\n| summarize EmailCount = count() by SenderFromAddress\n| sort by EmailCount desc',
      example_note: 'Now the senders with the most emails are right at the top — the grouping did the bucketing, the sort did the surfacing.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Count how many EmailEvents rows exist per SenderFromAddress.',
      hint: 'summarize count() by SenderFromAddress.',
      solution: 'EmailEvents\n| summarize count() by SenderFromAddress',
      solutionExplanation: 'One row per distinct sender, each with a count — the foundational shape for spotting any sender sending an unusual volume.',
      checks: [
        { label: 'References EmailEvents', test: (q) => q.includes('emailevents') },
        { label: 'Uses summarize count()', test: (q) => q.includes('summarize') && q.includes('count(') },
        { label: 'Groups by SenderFromAddress', test: (q) => /\bby\b/.test(q) && q.includes('senderfromaddress') },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Count EmailEvents rows grouped by both SenderFromAddress and RecipientEmailAddress — one row per sender/recipient pair.',
      hint: 'List both columns, comma-separated, after by.',
      solution: 'EmailEvents\n| summarize count() by SenderFromAddress, RecipientEmailAddress',
      solutionExplanation: 'Grouping by two columns creates one bucket per unique combination — much finer-grained than grouping by sender alone.',
      checks: [
        { label: 'Groups by SenderFromAddress', test: (q) => /\bby\b/.test(q) && q.includes('senderfromaddress') },
        { label: 'Also groups by RecipientEmailAddress', test: (q) => q.includes('recipientemailaddress') },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'Count EmailEvents per SenderFromAddress, name the result EmailCount, and sort the result so the highest-volume sender is first.',
      hint: 'summarize ... by ..., then pipe into sort by EmailCount desc.',
      solution: 'EmailEvents\n| summarize EmailCount = count() by SenderFromAddress\n| sort by EmailCount desc',
      solutionExplanation:
        'The summarize does the bucketing, the sort by ... desc surfaces the busiest sender at the top — grouping alone doesn\'t highlight anything until you also decide how to look at the result.',
      checks: [
        { label: 'Groups by SenderFromAddress with a named count() alias', test: (q) => /\w+\s*=\s*count\s*\(/.test(q) && q.includes('senderfromaddress') },
        { label: 'Sorts descending on the aggregated column', test: (q) => /\b(sort|order)\s+by\b/.test(q) && q.includes('desc') },
      ],
    },
  ],
};
