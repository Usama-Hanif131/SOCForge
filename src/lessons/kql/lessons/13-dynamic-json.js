import { tableRef } from '../tableRef.js';

export default {
  id: 'dynamic-json',
  title: '13. Dynamic Columns: parse_json(), mv-expand, tostring()',
  estimated_minutes: 15,
  table: tableRef('AuditLogs'),
  steps: [
    {
      title: 'Not every column is flat text — some are JSON in disguise',
      explanation:
        'Several real Sentinel tables store structured, nested data (an array, an object) inside a single column, typed as dynamic. AuditLogs\' real TargetResources column is exactly this — a JSON array describing every resource an operation touched. The earlier lessons in this app used a flattened TargetResourceName/TargetResourceType instead, for readability — this lesson shows you the real, unflattened shape, exposed here as TargetResourcesJson.',
      syntax: 'Column  -- looks like text, but is actually structured JSON',
      example_query: 'AuditLogs\n| project TargetResourcesJson',
      example_note: 'Each value looks like [{"displayName":"r.chen","type":"User"}] — a JSON array as a string, not yet something KQL treats as structured data.',
    },
    {
      title: 'parse_json(): turn that JSON string into a real dynamic value',
      explanation:
        'parse_json() parses a JSON-formatted string column into KQL\'s native dynamic type, which you can then index into with dot or bracket notation — Parsed[0].displayName, for instance. Without this step, the column is just a string that happens to look like JSON; KQL won\'t let you reach inside it.',
      syntax: 'extend Parsed = parse_json(Column)',
      example_query: 'AuditLogs\n| extend Parsed = parse_json(TargetResourcesJson)',
      example_note: 'Parsed is now real structured data — an array of objects you can index into, rather than an opaque string.',
    },
    {
      title: 'mv-expand: turn one row with an array into multiple rows, one per element',
      explanation:
        '"mv" is short for multi-value. When a dynamic column holds an array, mv-expand duplicates the row once per array element, replacing the column with just that one element each time. This matters because most of KQL\'s row-based operators (where, summarize, project) work naturally on one value per row — mv-expand is how you get there from "one row holding many values."',
      syntax: 'mv-expand Column',
      example_query: 'AuditLogs\n| extend Parsed = parse_json(TargetResourcesJson)\n| mv-expand Parsed',
      example_note:
        'If an operation touched three resources, this turns that one row into three — each with its own single Parsed element, ready to filter or project like any ordinary column value.',
    },
    {
      title: 'tostring(): convert a dynamic value back to plain text',
      explanation:
        'Once you\'ve pulled a piece out of a dynamic value (Parsed.displayName, say), it\'s often still typed as dynamic rather than a plain string, which can trip up later string operators. tostring() converts it explicitly, which is good practice before comparing it with ==, has, or similar.',
      syntax: 'tostring(DynamicValue)',
      example_query: 'AuditLogs\n| extend Parsed = parse_json(TargetResourcesJson)\n| mv-expand Parsed\n| extend TargetName = tostring(Parsed.displayName)',
      example_note: 'TargetName is now a plain string column, safe to filter on with where TargetName == "..." exactly like any other text column.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Parse the TargetResourcesJson column in AuditLogs into a real dynamic value called Parsed.',
      hint: 'extend Parsed = parse_json(Column).',
      solution: 'AuditLogs\n| extend Parsed = parse_json(TargetResourcesJson)',
      solutionExplanation: 'This is the required first step before you can index into the JSON at all — without it, TargetResourcesJson is just a string that happens to look like JSON.',
      checks: [
        { label: 'Uses extend', test: (q) => /\bextend\b/.test(q) },
        { label: 'Uses parse_json() on TargetResourcesJson', test: (q) => /parse_json\s*\(\s*targetresourcesjson\s*\)/.test(q) },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Parse TargetResourcesJson, then use mv-expand to turn each array element into its own row.',
      hint: 'parse_json() first, then mv-expand on the parsed column.',
      solution: 'AuditLogs\n| extend Parsed = parse_json(TargetResourcesJson)\n| mv-expand Parsed',
      solutionExplanation: 'Now every element of every operation\'s target-resource array is its own row — the shape needed before filtering or projecting individual target details.',
      checks: [
        { label: 'Uses parse_json()', test: (q) => /parse_json\s*\(/.test(q) },
        { label: 'Uses mv-expand', test: (q) => /\bmv-expand\b/.test(q) },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'Extend the ex2 query further: pull the displayName out of each expanded Parsed element into a plain-text TargetName column using tostring().',
      hint: 'extend TargetName = tostring(Parsed.displayName).',
      solution: 'AuditLogs\n| extend Parsed = parse_json(TargetResourcesJson)\n| mv-expand Parsed\n| extend TargetName = tostring(Parsed.displayName)',
      solutionExplanation:
        'TargetName is now an ordinary string column, safe to filter on with a plain where TargetName == "..." check just like any text field elsewhere in this app.',
      checks: [
        { label: 'Uses parse_json() and mv-expand', test: (q) => /parse_json\s*\(/.test(q) && /\bmv-expand\b/.test(q) },
        { label: 'Uses tostring() on Parsed.displayName', test: (q) => /tostring\s*\(\s*parsed\.displayname\s*\)/.test(q) },
      ],
    },
  ],
};
