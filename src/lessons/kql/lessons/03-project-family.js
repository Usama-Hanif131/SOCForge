import { tableRef } from '../tableRef.js';

export default {
  id: 'project-family',
  title: '3. Shaping Columns: project, extend, project-away, project-rename',
  estimated_minutes: 15,
  table: tableRef('DeviceProcessEvents'),
  steps: [
    {
      title: 'project: pick exactly the columns you want, in the order you want them',
      explanation:
        'Once a where clause has narrowed rows down to what you care about, a raw table row still carries every column the schema defines — most of which are irrelevant to the specific question you\'re answering. project trims the result to only the named columns, in the order listed. This isn\'t just cosmetic: a clean, minimal result set is what you\'d actually paste into an incident timeline or hand to a teammate.',
      syntax: 'TableName | where ... | project Col1, Col2, Col3',
      example_query: 'DeviceProcessEvents\n| where FileName == "powershell.exe"\n| project Timestamp, DeviceName, ProcessCommandLine',
      example_note: 'Same filtered rows as before the project stage — just three columns instead of ten, in the order that tells the story best (when, where, what command).',
    },
    {
      title: 'extend: add a new column without removing the others',
      explanation:
        'extend computes a new column from an expression and adds it alongside every existing column — unlike project, it doesn\'t drop anything you didn\'t name. Reach for extend when you need a derived value (a flag, a calculation, a reformatted string) to exist as its own column for a later stage — for example, a later summarize by that computed column.',
      syntax: 'TableName | extend NewColumn = expression',
      example_query: 'DeviceProcessEvents\n| where FileName == "powershell.exe"\n| extend IsEncoded = ProcessCommandLine has "-enc"',
      example_note:
        'IsEncoded is now a real column (true/false) sitting alongside every original column — useful if a later stage wants to group or filter on "was this an encoded command" as its own concept.',
    },
    {
      title: 'project-away: keep everything except a few noisy columns',
      explanation:
        'Sometimes it\'s easier to say what you DON\'T want than to list everything you do. project-away removes only the named columns and keeps everything else untouched — the mirror image of project.',
      syntax: 'TableName | project-away Col1, Col2',
      example_query: 'DeviceProcessEvents\n| project-away SHA256',
      example_note: 'Every column survives except SHA256 — handy when a table has one or two columns you never need but the rest of the schema is genuinely useful.',
    },
    {
      title: 'project-rename: give a column a clearer name without moving it',
      explanation:
        'project-rename changes a column\'s name in place, keeping its position and every other column untouched. Useful when you\'re about to join two tables that both have a column with the same generic name (like Timestamp) and you want to disambiguate before the join, not after.',
      syntax: 'TableName | project-rename NewName = OldName',
      example_query: 'DeviceProcessEvents\n| project-rename ExecutedAt = Timestamp',
      example_note: 'Timestamp is now called ExecutedAt everywhere downstream — the data hasn\'t changed, only the label.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt:
        'Filter DeviceProcessEvents to rows where InitiatingProcessFileName is "winword.exe", then project just Timestamp, DeviceName, FileName, and ProcessCommandLine.',
      hint: 'where first (it needs the full rows), then project trims columns from what where already narrowed down.',
      solution: 'DeviceProcessEvents\n| where InitiatingProcessFileName == "winword.exe"\n| project Timestamp, DeviceName, FileName, ProcessCommandLine',
      solutionExplanation:
        'This surfaces exactly what Word spawned, with only the four columns that actually matter for that story — the same shape a real Word-macro-malware pivot query takes.',
      checks: [
        { label: 'Filters on InitiatingProcessFileName == winword.exe', test: (q) => q.includes('initiatingprocessfilename') && q.includes('winword') },
        { label: 'Uses project', test: (q) => q.includes('project') },
        { label: 'Projects at least Timestamp, DeviceName, FileName, ProcessCommandLine', test: (q) => ['timestamp', 'devicename', 'filename', 'processcommandline'].every((c) => q.includes(c)) },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'Filter to FileName == "powershell.exe", then use extend to add a new column IsEncoded that\'s true when ProcessCommandLine has the token "-enc".',
      hint: 'extend NewColumn = expression — the expression here is the same has check from the string-operators concept.',
      solution: 'DeviceProcessEvents\n| where FileName == "powershell.exe"\n| extend IsEncoded = ProcessCommandLine has "-enc"',
      solutionExplanation:
        'IsEncoded now exists as a genuine column you could filter or group on in a later stage — this is the building block a later lesson uses to summarize encoded vs. plain PowerShell usage by host.',
      checks: [
        { label: 'Filters FileName == powershell.exe', test: (q) => q.includes('filename') && q.includes('powershell') },
        { label: 'Uses extend to define a new column', test: (q) => /\bextend\b/.test(q) },
        { label: 'References -enc in the extend expression', test: (q) => q.includes('-enc') },
      ],
    },
    {
      id: 'ex3',
      prompt: 'Return DeviceProcessEvents with the SHA256 column removed, keeping every other column.',
      hint: 'project-away removes only what you name.',
      solution: 'DeviceProcessEvents\n| project-away SHA256',
      solutionExplanation: 'Every column survives except SHA256 — the shape you\'d use to declutter a result set of one specific column you don\'t need for this particular question.',
      checks: [
        { label: 'References DeviceProcessEvents', test: (q) => q.includes('deviceprocessevents') },
        { label: 'Uses project-away on SHA256', test: (q) => q.includes('project-away') && q.includes('sha256') },
      ],
    },
    {
      id: 'ex4',
      prompt: 'Rename the Timestamp column to ExecutedAt using project-rename, without dropping or reordering any other column.',
      hint: 'project-rename NewName = OldName.',
      solution: 'DeviceProcessEvents\n| project-rename ExecutedAt = Timestamp',
      solutionExplanation: 'A pure rename — every other column, and every row\'s data, is untouched. Only the label Timestamp is now ExecutedAt for the rest of the query.',
      checks: [
        { label: 'Uses project-rename', test: (q) => q.includes('project-rename') },
        { label: 'Renames Timestamp to ExecutedAt', test: (q) => q.includes('executedat') && q.includes('timestamp') },
      ],
    },
  ],
};
