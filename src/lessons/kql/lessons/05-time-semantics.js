import { tableRef } from '../tableRef.js';

export default {
  id: 'time-semantics',
  title: '5. Time Semantics: datetime, ago(), between, bin()',
  estimated_minutes: 16,
  table: tableRef('SecurityEvent'),
  steps: [
    {
      title: 'Why time is the first filter in almost every real query',
      explanation:
        'A production Sentinel workspace can hold months of data across dozens of tables — millions or billions of rows. Before you even think about what you\'re looking for, you almost always constrain when you\'re looking, both for query performance and because "is this normal" only makes sense relative to a time window (an hour, a shift, a day). TimeGenerated (or Timestamp, depending on the table) is that anchor column.',
      syntax: 'TableName | where TimeGenerated > ago(1h)',
      example_query: 'SecurityEvent\n| where TimeGenerated > ago(1h)',
      example_note: 'ago(1h) means "one hour before right now." Anything with a TimeGenerated more recent than that survives.',
    },
    {
      title: 'ago() takes a timespan literal, not a plain number',
      explanation:
        'KQL timespans are a number immediately followed by a unit letter, no space: 15m (minutes), 2h (hours), 7d (days). ago(30) with no unit isn\'t valid the way ago(30m) is — the unit is what tells KQL what "30" even means.',
      syntax: 'ago(15m)  ago(2h)  ago(7d)',
      example_query: 'SecurityEvent\n| where TimeGenerated > ago(7d)',
      example_note: 'Everything from the last 7 days. Swap the number/unit for a tighter or wider window depending on what you\'re hunting.',
    },
    {
      title: 'between: an explicit start/end window',
      explanation:
        'When you need a fixed historical window instead of "relative to right now" — reconstructing an incident from a specific date, for instance — between lets you name both endpoints directly.',
      syntax: 'where TimeGenerated between (datetime(2026-07-20) .. datetime(2026-07-22))',
      example_query: 'SecurityEvent\n| where TimeGenerated between (datetime(2026-07-20) .. datetime(2026-07-23))',
      example_note: 'Everything generated within that specific 3-day span — the shape you\'d use once you already know roughly when an incident happened and want to see everything around it.',
    },
    {
      title: 'bin(): bucket time into fixed-size windows',
      explanation:
        'bin(Column, size) rounds a datetime down to the start of its containing bucket — bin(TimeGenerated, 1h) turns 14:37 into 14:00. On its own it doesn\'t filter anything; its real power shows up paired with summarize by bin(...), which turns "every individual event" into "one row per hour (or day, or 5-minute window)," the shape behind almost every activity-over-time chart a SOC dashboard shows.',
      syntax: 'summarize count() by bin(TimeGenerated, 1h)',
      example_query: 'SecurityEvent\n| where EventID == 4625\n| summarize count() by bin(TimeGenerated, 1h)',
      example_note:
        'One row per hour, each with a count of failed logons in that hour — this is how you\'d spot "there was an unusual spike between 7 and 8 AM" instead of scrolling through hundreds of individual rows.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Filter SecurityEvent to events generated within the last 24 hours.',
      hint: 'ago() with a "d" unit for days, or "h" for a 24-hour window either way.',
      solution: 'SecurityEvent\n| where TimeGenerated > ago(24h)',
      solutionExplanation: 'ago(24h) (or equivalently ago(1d)) anchors the window to "right now minus 24 hours" — the timespan literal\'s unit is what makes the number meaningful.',
      checks: [
        { label: 'References TimeGenerated', test: (q) => q.includes('timegenerated') },
        { label: 'Uses ago() with a valid timespan literal', test: (q) => /ago\s*\(\s*\d+\s*[a-z]+\s*\)/.test(q) },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Filter SecurityEvent to events from within the last 7 days AND with EventID 4625 (failed logons).',
      hint: 'Two conditions: one on TimeGenerated with ago(7d), one on EventID.',
      solution: 'SecurityEvent\n| where TimeGenerated > ago(7d)\n| where EventID == 4625',
      solutionExplanation: 'Chaining the time filter first, then the event filter, mirrors how a real investigation narrows down: first "what timeframe," then "what kind of event."',
      checks: [
        { label: 'Uses ago() on TimeGenerated', test: (q) => q.includes('timegenerated') && /ago\s*\(\s*7\s*d\s*\)/.test(q) },
        { label: 'Filters EventID 4625', test: (q) => q.includes('4625') },
      ],
    },
    {
      id: 'ex3',
      prompt: 'Using between, filter SecurityEvent to only the window from 2026-07-21 to 2026-07-22.',
      hint: 'where Column between (datetime(start) .. datetime(end))',
      solution: 'SecurityEvent\n| where TimeGenerated between (datetime(2026-07-21) .. datetime(2026-07-22))',
      solutionExplanation: 'between with two explicit datetime() literals is how you pin a query to a specific historical window instead of "relative to right now."',
      checks: [
        { label: 'Uses between', test: (q) => /\bbetween\b/.test(q) },
        { label: 'Uses datetime() literals', test: (q) => /datetime\s*\(/.test(q) },
      ],
    },
    {
      id: 'ex4',
      prompt: 'Bucket SecurityEvent failed logons (EventID 4625) into 1-hour windows and count how many happened in each window.',
      hint: 'summarize count() by bin(TimeGenerated, 1h), after filtering to EventID 4625.',
      solution: 'SecurityEvent\n| where EventID == 4625\n| summarize count() by bin(TimeGenerated, 1h)',
      solutionExplanation:
        'This is the query shape behind "show me failed logons per hour" — one row per hour bucket, each with its own count, so a sudden spike stands out immediately instead of being buried in a flat row list.',
      checks: [
        { label: 'Filters EventID 4625', test: (q) => q.includes('4625') },
        { label: 'Uses summarize count()', test: (q) => q.includes('summarize') && q.includes('count(') },
        { label: 'Buckets by bin(TimeGenerated, ...)', test: (q) => /bin\s*\(\s*timegenerated/.test(q) },
      ],
    },
  ],
};
