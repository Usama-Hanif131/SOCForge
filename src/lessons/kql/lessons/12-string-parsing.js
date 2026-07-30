import { tableRef } from '../tableRef.js';

export default {
  id: 'string-parsing',
  title: '12. Pulling Structure Out of Strings: split(), extract(), parse',
  estimated_minutes: 16,
  tables: [tableRef('SigninLogs'), tableRef('DeviceProcessEvents')],
  steps: [
    {
      title: 'split(): break a string into pieces on a separator',
      explanation:
        'split(String, "separator") returns an array of the pieces. Array indexing in KQL starts at 0, so split("a.b.c", ".")[0] is "a", [1] is "b". This is the simplest tool for pulling out one piece of a predictably-structured string — a domain from an email address, a filename from a path.',
      syntax: 'split(String, "separator")[index]',
      example_query: 'SigninLogs\n| extend Domain = split(UserPrincipalName, "@")[1]',
      example_note: 'Domain now holds just the part after @ — "corp.onmicrosoft.com" for every row, extracted from the full UPN.',
    },
    {
      title: 'extract(): pull one piece out using a regex capture group',
      explanation:
        'extract(regexPattern, captureGroupNumber, String) runs a regex against the string and returns just the Nth parenthesized capture group — more powerful than split() when the piece you want isn\'t cleanly separated by one fixed character, but follows a recognizable pattern.',
      syntax: 'extract(@"pattern with (a group)", 1, String)',
      example_query: 'DeviceProcessEvents\n| where ProcessCommandLine has "-enc"\n| extend EncodedBlob = extract(@"-enc\\s+(\\S+)", 1, ProcessCommandLine)',
      example_note: 'EncodedBlob now holds just the base64-looking payload after the -enc flag — the actual thing worth decoding and inspecting, pulled cleanly out of the full command line.',
    },
    {
      title: 'parse: match a whole template in one readable step',
      explanation:
        'For pulling multiple pieces out of a consistently-shaped string at once, the parse operator lets you write a template with literal text and named placeholders, closer to how you\'d describe the pattern in English than a regex would be. It\'s KQL-specific syntax (not a function call like split/extract), which is why it deserves its own mention.',
      syntax: 'parse Column with * "literal text" NewColumn',
      example_query: 'DeviceProcessEvents\n| where ProcessCommandLine has "-enc"\n| parse ProcessCommandLine with * "-enc " EncodedBlob',
      example_note: 'Same result as the extract() example, expressed as "match anything, then the literal text -enc, then capture everything after it into EncodedBlob" — often more readable for simple, single-pattern extractions.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'In SigninLogs, use split() to extend each row with a Domain column containing just the part of UserPrincipalName after the @.',
      hint: 'split(UserPrincipalName, "@")[1] — index 1 is the second piece.',
      solution: 'SigninLogs\n| extend Domain = split(UserPrincipalName, "@")[1]',
      solutionExplanation: 'split() on "@" breaks the UPN into ["username", "domain"] — index [1] grabs the domain half.',
      checks: [
        { label: 'Uses extend to define a new column', test: (q) => /\bextend\b/.test(q) },
        { label: 'Uses split() on UserPrincipalName with "@"', test: (q) => /split\s*\(\s*userprincipalname\s*,\s*"@"\s*\)/.test(q) },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'In DeviceProcessEvents, filter to rows with an encoded PowerShell command (ProcessCommandLine has "-enc"), then use extract() to pull just the base64 blob into a new EncodedBlob column.',
      hint: 'extract(@"-enc\\s+(\\S+)", 1, ProcessCommandLine) — group 1 is what\'s inside the parentheses.',
      solution: 'DeviceProcessEvents\n| where ProcessCommandLine has "-enc"\n| extend EncodedBlob = extract(@"-enc\\s+(\\S+)", 1, ProcessCommandLine)',
      solutionExplanation: 'The regex captures everything after "-enc " up to the next whitespace — exactly the payload an analyst would copy out to decode separately.',
      checks: [
        { label: 'Filters ProcessCommandLine has "-enc"', test: (q) => q.includes('processcommandline') && q.includes('-enc') },
        { label: 'Uses extract() with a capture group', test: (q) => /extract\s*\(/.test(q) },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'Do the same extraction as ex2, but using the parse operator instead of extract() — match "* -enc " literally, then capture the rest into EncodedBlob.',
      hint: 'parse Column with * "-enc " NewColumn.',
      solution: 'DeviceProcessEvents\n| where ProcessCommandLine has "-enc"\n| parse ProcessCommandLine with * "-enc " EncodedBlob',
      solutionExplanation: 'Same result as extract(), just written as a template match instead of a regex — worth knowing both, since real production queries use whichever reads clearer for the specific pattern.',
      checks: [
        { label: 'Filters ProcessCommandLine has "-enc"', test: (q) => q.includes('processcommandline') && q.includes('-enc') },
        { label: 'Uses the parse operator with "-enc "', test: (q) => /\bparse\b/.test(q) && q.includes('-enc') },
      ],
    },
  ],
};
