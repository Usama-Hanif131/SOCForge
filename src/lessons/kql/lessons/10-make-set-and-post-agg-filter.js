import { tableRef } from '../tableRef.js';

export default {
  id: 'make-set-and-post-agg-filter',
  title: '10. make_set()/make_list() & Filtering After summarize',
  estimated_minutes: 15,
  table: tableRef('DeviceNetworkEvents'),
  steps: [
    {
      title: 'make_set(): collect the distinct values themselves, not just a count',
      explanation:
        'dcount() tells you HOW MANY distinct values a group touched; make_set() tells you WHAT they actually were, collected into an array with duplicates removed. Reach for make_set() when the count alone isn\'t enough to act on — you need to actually see which domains, which hosts, which accounts were involved.',
      syntax: 'summarize make_set(Column) by GroupColumn',
      example_query: 'DeviceNetworkEvents\n| summarize make_set(RemoteUrl) by DeviceName',
      example_note: 'One row per device, each with the actual list of distinct domains that device contacted — not just a number, the names themselves.',
    },
    {
      title: 'make_list(): the same idea, but keeps duplicates and order',
      explanation:
        'make_list() collects every value in the group, including repeats, generally in the order encountered — useful when the sequence or frequency of repeated values matters (e.g. reconstructing a literal sequence of commands run), whereas make_set() is for "what\'s the distinct universe of values."',
      syntax: 'summarize make_list(Column) by GroupColumn',
      example_query: 'DeviceNetworkEvents\n| summarize make_list(RemoteUrl) by DeviceName',
      example_note: 'Same idea as make_set, but if a device hit github.com five times, it appears five times in this list — the raw sequence, not the deduplicated set.',
    },
    {
      title: 'There\'s no HAVING — you filter an aggregate by piping into another where',
      explanation:
        'Coming from SQL, the instinct is to reach for HAVING to filter on an aggregated value. KQL has no such keyword — because summarize just produces ordinary rows with ordinary columns, a plain where after it works exactly the same as filtering any other query result. This is worth internalizing early: in KQL, "filter after aggregating" is not a special case, it\'s just... piping again.',
      syntax: 'summarize Alias = aggregate(...) by GroupColumn\n| where Alias > threshold',
      example_query: 'DeviceNetworkEvents\n| summarize DistinctDomains = dcount(RemoteUrl) by DeviceName\n| where DistinctDomains > 5',
      example_note:
        'DistinctDomains is just a normal column at this point in the pipeline — where treats it identically to any raw column, because by the time this stage runs, the "aggregation" already happened in the previous stage.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'For each device in DeviceNetworkEvents, collect the distinct set of domains (RemoteUrl) it contacted.',
      hint: 'make_set(Column) by GroupColumn.',
      solution: 'DeviceNetworkEvents\n| summarize make_set(RemoteUrl) by DeviceName',
      solutionExplanation: 'One row per device, each with the actual distinct list of domains — not just how many, but which ones.',
      checks: [
        { label: 'References DeviceNetworkEvents', test: (q) => q.includes('devicenetworkevents') },
        { label: 'Uses make_set on RemoteUrl', test: (q) => /make_set\s*\(\s*remoteurl/.test(q) },
        { label: 'Groups by DeviceName', test: (q) => /\bby\b/.test(q) && q.includes('devicename') },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'Count the distinct domains each device contacted (DistinctDomains = dcount(RemoteUrl) by DeviceName), then keep only devices touching more than 5 distinct domains.',
      hint: 'summarize ... by ..., then a follow-up where on the aggregated alias — no HAVING keyword needed.',
      solution: 'DeviceNetworkEvents\n| summarize DistinctDomains = dcount(RemoteUrl) by DeviceName\n| where DistinctDomains > 5',
      solutionExplanation:
        'By the time the second where runs, DistinctDomains is just an ordinary column — this is the whole "no HAVING, just pipe again" idea in action.',
      checks: [
        { label: 'Uses a named dcount() alias grouped by DeviceName', test: (q) => /dcount\s*\(/.test(q) && q.includes('devicename') },
        { label: 'Filters on the aggregated alias with a numeric threshold', test: (q) => /[<>]=?\s*\d/.test(q) },
      ],
    },
    {
      id: 'ex3',
      prompt: 'For each device, collect the full list (with repeats) of every domain it contacted, in order — using make_list instead of make_set.',
      hint: 'Same shape as ex1, but make_list keeps duplicates.',
      solution: 'DeviceNetworkEvents\n| summarize make_list(RemoteUrl) by DeviceName',
      solutionExplanation:
        'Unlike ex1\'s make_set, a domain the device hit multiple times shows up multiple times here — useful when the repetition itself (or the order) is part of the story.',
      checks: [
        { label: 'Uses make_list on RemoteUrl', test: (q) => /make_list\s*\(\s*remoteurl/.test(q) },
        { label: 'Groups by DeviceName', test: (q) => /\bby\b/.test(q) && q.includes('devicename') },
      ],
    },
  ],
};
