import { tableRef } from '../tableRef.js';

export default {
  id: 'summarize-count',
  title: '6. summarize & count() — Turning Rows Into Insight',
  estimated_minutes: 15,
  table: tableRef('DeviceProcessEvents'),
  steps: [
    {
      title: 'Every row answers a small question; summarize answers a big one',
      explanation:
        'where and project operate row-by-row — each row survives or doesn\'t, independent of every other row. summarize is fundamentally different: it collapses many rows into fewer, computing an aggregate (a count, a sum, a distinct count...) across each group. This is the single biggest conceptual jump in the whole language — once you\'re comfortable with "many rows in, one summary row out," most of KQL\'s real analytical power opens up.',
      syntax: 'TableName | summarize count()',
      example_query: 'DeviceProcessEvents\n| summarize count()',
      example_note: 'One row, one number: how many process-start events exist in the whole table right now. Every individual row is gone — only the aggregate remains.',
    },
    {
      title: 'Name the result with Alias =',
      explanation:
        'count() alone produces a column literally named Count. Give it a clearer name with Alias = count() — this matters more than it looks like it should, because once you start chaining summarize with a following where (covered later), you need a name to refer back to.',
      syntax: 'summarize Alias = count()',
      example_query: 'DeviceProcessEvents\n| where FileName == "powershell.exe"\n| summarize PowerShellLaunches = count()',
      example_note: 'Same aggregate as before, but the result column is now named PowerShellLaunches instead of the generic Count — self-documenting when someone else reads this query later.',
    },
    {
      title: 'summarize without by collapses to ONE row for the whole table',
      explanation:
        'Without a by clause (covered in the next lesson), summarize has no way to know you want separate counts per host, per user, per anything — it just gives you one grand total across every row that reached it. That\'s rarely the final answer you want in a real investigation, but it\'s the essential first building block before adding grouping.',
      syntax: 'TableName | where ... | summarize count()',
      example_query: 'DeviceProcessEvents\n| where InitiatingProcessFileName == "winword.exe"\n| summarize count()',
      example_note: 'One number: how many processes Word has spawned across every device in the whole dataset, combined.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Count the total number of rows in DeviceProcessEvents.',
      hint: 'summarize count() with no by clause.',
      solution: 'DeviceProcessEvents\n| summarize count()',
      solutionExplanation: 'The simplest possible summarize — one row, one number, the whole table\'s row count.',
      checks: [
        { label: 'References DeviceProcessEvents', test: (q) => q.includes('deviceprocessevents') },
        { label: 'Uses summarize count()', test: (q) => q.includes('summarize') && q.includes('count(') },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Count how many DeviceProcessEvents rows have FileName equal to "powershell.exe", naming the result column PowerShellLaunches.',
      hint: 'Filter first, then summarize Alias = count().',
      solution: 'DeviceProcessEvents\n| where FileName == "powershell.exe"\n| summarize PowerShellLaunches = count()',
      solutionExplanation: 'Filtering first narrows what summarize even sees — the count only reflects PowerShell launches, and the alias makes the result self-explanatory.',
      checks: [
        { label: 'Filters FileName == powershell.exe', test: (q) => q.includes('filename') && q.includes('powershell') },
        { label: 'Uses summarize with a named alias for count()', test: (q) => /\w+\s*=\s*count\s*\(/.test(q) },
      ],
    },
    {
      id: 'ex3',
      prompt: 'Count how many DeviceProcessEvents rows were initiated by winword.exe (InitiatingProcessFileName), naming the result WordSpawnedProcesses.',
      hint: 'Same shape as ex2, different filter field and alias.',
      solution: 'DeviceProcessEvents\n| where InitiatingProcessFileName == "winword.exe"\n| summarize WordSpawnedProcesses = count()',
      solutionExplanation: 'Same pattern as before — filter to define the population, then summarize count() to answer "how many."',
      checks: [
        { label: 'Filters InitiatingProcessFileName == winword.exe', test: (q) => q.includes('initiatingprocessfilename') && q.includes('winword') },
        { label: 'Uses a named count() alias', test: (q) => /\w+\s*=\s*count\s*\(/.test(q) },
      ],
    },
  ],
};
