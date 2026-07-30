import { tableRef } from '../tableRef.js';

export default {
  id: 'string-operators',
  title: '11. String Matching: has, contains, startswith, endswith, regex',
  estimated_minutes: 18,
  table: tableRef('DeviceProcessEvents'),
  steps: [
    {
      title: 'Every string operator is a precision/recall trade-off',
      explanation:
        'There isn\'t one "correct" string operator — each one draws the line between matching too little (missing real hits) and matching too much (drowning in false positives) differently. Picking the right one is a judgment call based on what you\'re actually hunting for, not a syntax detail. That judgment is the actual skill this lesson is teaching — the operators themselves are simple.',
      syntax: '== has contains startswith endswith matches regex',
      example_query: 'DeviceProcessEvents\n| where ProcessCommandLine == "powershell.exe"',
      example_note: '== is exact match — the strictest, highest-precision, lowest-recall option. A command line with even one extra character (which almost all of them have — arguments, flags, quotes) won\'t match at all.',
    },
    {
      title: 'has: whole-word matching — fast and low false-positive',
      explanation:
        'has looks for the term as a distinct token (split on non-alphanumeric boundaries), not as a raw substring. This means has "cmd" would NOT match "cmdlet" or "cmd.exe" (the token is "cmd" but surrounded by a period, so it depends on tokenization specifics) the way contains would — has is both faster and safer against accidental partial-word matches in real Sentinel/Defender, which is why it\'s the recommended default for command-line keyword hunting.',
      syntax: 'where Column has "token"',
      example_query: 'DeviceProcessEvents\n| where ProcessCommandLine has "-enc"',
      example_note: 'Finds the encoded-command flag as a distinct token — the standard way real detections check for this specific PowerShell invocation pattern.',
    },
    {
      title: 'contains: raw substring match — highest recall, easiest to over-match',
      explanation:
        'contains matches the term anywhere inside the string, with no regard for word boundaries. It will catch things has would miss (a token embedded inside a longer word) but it will also match unintended substrings — searching contains "admin" would also match "administrator", "adminservice", or a filename that happens to contain those letters. Use it when you genuinely need substring flexibility, not as a lazy default.',
      syntax: 'where Column contains "substring"',
      example_query: 'DeviceProcessEvents\n| where ProcessCommandLine contains "whoami"',
      example_note: 'Matches "whoami", "whoami.exe", "cmd.exe /c whoami /all" — any occurrence, anywhere in the string.',
    },
    {
      title: 'startswith / endswith: anchor the match to one end of the string',
      explanation:
        'These are precise in a different direction than has/contains — they don\'t care about word boundaries, only about position. endswith is especially useful for file extensions and domains (a URL ending in ".ru" or a filename ending in ".ps1"); startswith is useful for path prefixes.',
      syntax: 'where Column startswith "prefix"\nwhere Column endswith "suffix"',
      example_query: 'DeviceProcessEvents\n| where FileName endswith ".exe"',
      example_note: 'Matches any FileName ending in .exe — position-anchored, unlike has/contains which don\'t care where in the string the match falls.',
    },
    {
      title: 'matches regex: full pattern matching, for when nothing simpler fits',
      explanation:
        'When the pattern you\'re hunting for isn\'t a fixed token but a SHAPE (a specific structure of characters), regular expressions are the tool. This is the most powerful and also the easiest to get subtly wrong — treat it as a last resort after has/contains/startswith/endswith have genuinely proven insufficient, not a default reach.',
      syntax: 'where Column matches regex @"pattern"',
      example_query: 'DeviceProcessEvents\n| where ProcessCommandLine matches regex @"-enc\\s+[A-Za-z0-9+/=]{20,}"',
      example_note: 'Matches an encoded-command flag followed by a long base64-looking blob — far more specific than has "-enc" alone, at the cost of being harder to read and maintain.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Using has, find every DeviceProcessEvents row whose ProcessCommandLine contains the encoded-command flag "-enc" as a distinct token.',
      hint: 'where Column has "token".',
      solution: 'DeviceProcessEvents\n| where ProcessCommandLine has "-enc"',
      solutionExplanation: 'has is the recommended default for command-line keyword hunting — faster and less prone to accidental partial-word matches than contains.',
      checks: [
        { label: 'Uses has (not contains)', test: (q) => /\bhas\b/.test(q) && !/\bcontains\b/.test(q) },
        { label: 'Searches ProcessCommandLine for -enc', test: (q) => q.includes('processcommandline') && q.includes('-enc') },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Using contains, find every row where ProcessCommandLine has "whoami" appearing anywhere in the string.',
      hint: 'where Column contains "substring" — no word-boundary requirement.',
      solution: 'DeviceProcessEvents\n| where ProcessCommandLine contains "whoami"',
      solutionExplanation: 'contains is the right call here since "whoami" could appear as part of a longer command-line string in various positions — no need for word-boundary precision.',
      checks: [
        { label: 'Uses contains', test: (q) => /\bcontains\b/.test(q) },
        { label: 'Searches ProcessCommandLine for whoami', test: (q) => q.includes('processcommandline') && q.includes('whoami') },
      ],
    },
    {
      id: 'ex3',
      prompt: 'Using endswith, find every row where FileName ends in ".exe".',
      hint: 'where Column endswith "suffix".',
      solution: 'DeviceProcessEvents\n| where FileName endswith ".exe"',
      solutionExplanation: 'endswith anchors to the end of the string — the right tool for a file-extension check, since a substring search could otherwise match ".exe" appearing mid-filename by coincidence.',
      checks: [
        { label: 'Uses endswith', test: (q) => /\bendswith\b/.test(q) },
        { label: 'Checks FileName for .exe', test: (q) => q.includes('filename') && q.includes('.exe') },
      ],
    },
    {
      id: 'ex4',
      prompt:
        'Write a query using has that would catch encoded PowerShell invocations, then explain to yourself why has is preferable to == here — then submit the has version (== would essentially never match a real command line).',
      hint: 'This is the same idea as ex1, reinforcing when NOT to reach for exact match on a long string.',
      solution: 'DeviceProcessEvents\n| where FileName == "powershell.exe"\n| where ProcessCommandLine has "-enc"',
      solutionExplanation:
        'FileName is short and exact-matchable (== is fine there), but ProcessCommandLine is long and highly variable — has is what makes the second condition realistic to match at all.',
      checks: [
        { label: 'Uses == for the short, exact FileName check', test: (q) => q.includes('filename') && q.includes('==') && q.includes('powershell.exe') },
        { label: 'Uses has for the variable ProcessCommandLine check', test: (q) => q.includes('processcommandline') && /\bhas\b/.test(q) && q.includes('-enc') },
      ],
    },
  ],
};
