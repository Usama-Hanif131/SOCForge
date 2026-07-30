import { tableRef } from '../tableRef.js';

export default {
  id: 'where-and-boolean-logic',
  title: '2. Filtering with where & Boolean Logic',
  estimated_minutes: 18,
  table: tableRef('SigninLogs'),
  steps: [
    {
      title: 'where is a keep filter, not a "search"',
      explanation:
        'where evaluates its condition against every row independently and keeps the ones where it\'s true. It\'s not fuzzy, it\'s not a text search across the whole row — it always checks one specific column against one specific value or expression. If you find yourself unsure what a where clause will match, ask "what column, what comparison, what value" — that\'s all it ever is.',
      syntax: 'TableName | where Column == value',
      example_query: 'SigninLogs\n| where ResultType == 0',
      example_note: 'Keeps only successful sign-ins (ResultType 0 is Entra ID\'s success code). Every other ResultType is dropped.',
    },
    {
      title: 'Numbers vs. strings: quotes are not optional',
      explanation:
        'EventID, ResultType, LogonType — these are numbers, and numbers are compared bare: EventID == 4625. Anything textual — a username, an IP as text, a city name — needs double quotes: UserPrincipalName == "r.chen@corp.onmicrosoft.com". Forgetting the quotes on a string value is one of the most common real KQL typos, and it fails silently (no rows) rather than erroring loudly, so it\'s worth checking first when a query "should" match something and doesn\'t.',
      syntax: 'where NumericColumn == 4625\nwhere StringColumn == "some value"',
      example_query: 'SigninLogs\n| where UserPrincipalName == "r.chen@corp.onmicrosoft.com"',
      example_note: 'The UPN is a string, so it\'s quoted. Compare to ResultType == 0 in the step above — no quotes, because it\'s numeric.',
    },
    {
      title: '!= , > , < , >= , <= — comparisons work like you\'d expect',
      explanation:
        '!= excludes a value instead of matching it. The four inequality operators work on numbers and on datetimes (which are really just numbers under the hood — more on that in the time-semantics lesson). They do NOT do anything meaningful on arbitrary text beyond alphabetical ordering, so save them for numeric/time columns.',
      syntax: 'where Column != value\nwhere NumericColumn > 100',
      example_query: 'SigninLogs\n| where ResultType != 0',
      example_note:
        'This is the idiomatic way to mean "any kind of failure" in SigninLogs, since failures use many different non-zero codes (50126, 50053, ...) rather than one single "failed" flag.',
    },
    {
      title: 'and / or combine conditions inside ONE where',
      explanation:
        'Multiple conditions in a single where, joined by and, must ALL be true for a row to survive — this is equivalent to (and interchangeable with) chaining separate | where stages, which you already saw in the pipes lesson. or is different: only one side needs to be true. Mixing and/or in the same clause needs parentheses to control which comparisons group together, exactly like in algebra.',
      syntax: 'where CondA and CondB\nwhere CondA or CondB\nwhere (CondA or CondB) and CondC',
      example_query: 'SigninLogs\n| where ResultType != 0 and CountryOrRegion != "US"',
      example_note:
        'Both conditions must hold: the sign-in failed AND it came from outside the US. Swap and for or and you\'d instead get "failed OR foreign" — a much broader, noisier set of rows.',
    },
    {
      title: 'not negates a whole condition',
      explanation:
        'not flips a condition\'s truth value. It\'s most useful when the condition itself is easier to state positively than negatively — "not (this is one of our known-good apps)" reads better than trying to write "is none of these five specific apps" directly.',
      syntax: 'where not(Condition)',
      example_query: 'SigninLogs\n| where not(ConditionalAccessStatus == "success")',
      example_note: 'Equivalent to ConditionalAccessStatus != "success", but not() reads naturally once conditions get more complex than a single equality check.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Filter SigninLogs to sign-ins where ConditionalAccessStatus equals "notApplied" — remember this is a string value.',
      hint: 'String columns need double quotes around the value.',
      solution: 'SigninLogs\n| where ConditionalAccessStatus == "notApplied"',
      solutionExplanation: 'ConditionalAccessStatus is text, so "notApplied" must be quoted — bare notApplied would be treated as a column reference and fail.',
      checks: [
        { label: 'References SigninLogs', test: (q) => q.includes('signinlogs') },
        { label: 'Filters ConditionalAccessStatus as a quoted string', test: (q) => q.includes('conditionalaccessstatus') && q.includes('"notapplied"') },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Filter SigninLogs to every sign-in that was NOT a success — i.e. any failure, regardless of which specific error code.',
      hint: 'ResultType is numeric; 0 means success. You want "not equal to 0".',
      solution: 'SigninLogs\n| where ResultType != 0',
      solutionExplanation: 'This is the standard "any failure" filter for SigninLogs — it doesn\'t matter which of the many non-zero codes fired, only that the sign-in didn\'t succeed.',
      checks: [
        { label: 'Filters ResultType with an inequality', test: (q) => q.includes('resulttype') && q.includes('!=') && q.includes('0') },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'Write a query that returns failed sign-ins (ResultType != 0) that ALSO came from outside the US (CountryOrRegion != "US") — both conditions must hold on the same row.',
      hint: 'Combine both conditions with and, either in one where or as two chained | where stages.',
      solution: 'SigninLogs\n| where ResultType != 0 and CountryOrRegion != "US"',
      solutionExplanation:
        'Whether you write this as one where with and, or as two separate | where stages, KQL treats them identically — both conditions must be true for the same row to survive.',
      checks: [
        { label: 'Filters on failed sign-ins', test: (q) => q.includes('resulttype') && q.includes('!=') },
        { label: 'Filters on non-US country', test: (q) => q.includes('countryorregion') && q.includes('us') },
        { label: 'Combines both conditions (and, or two chained where stages)', test: (q) => q.includes('and') || (q.match(/\bwhere\b/g) || []).length >= 2 },
      ],
    },
    {
      id: 'ex4',
      prompt:
        'Write a query returning sign-ins where EITHER the app is not "Office 365 Exchange Online" OR the sign-in failed — a broader net using or instead of and.',
      hint: 'or only needs one side to be true; wrap each side\'s comparison so it\'s clear what\'s being compared.',
      solution: 'SigninLogs\n| where AppDisplayName != "Office 365 Exchange Online" or ResultType != 0',
      solutionExplanation:
        'With or, a row only needs to satisfy one side — this returns a much larger set than the and version in ex3 would on the same conditions, which is exactly the kind of difference worth noticing when a query "matches way more than expected."',
      checks: [
        { label: 'References AppDisplayName', test: (q) => q.includes('appdisplayname') },
        { label: 'References ResultType', test: (q) => q.includes('resulttype') },
        { label: 'Combines with or', test: (q) => /\bor\b/.test(q) },
      ],
    },
    {
      id: 'ex5',
      prompt: 'Using not(), write a query that returns every sign-in where the ConditionalAccessStatus is NOT "success".',
      hint: 'not(Condition) flips whatever\'s inside the parentheses.',
      solution: 'SigninLogs\n| where not(ConditionalAccessStatus == "success")',
      solutionExplanation:
        'Functionally identical to ConditionalAccessStatus != "success" — this exercise is really about recognizing not() as an alternative shape you\'ll see in real queries, especially once the condition inside gets more complex than one equality check.',
      checks: [
        { label: 'Uses not()', test: (q) => /\bnot\s*\(/.test(q) },
        { label: 'References ConditionalAccessStatus and success', test: (q) => q.includes('conditionalaccessstatus') && q.includes('success') },
      ],
    },
  ],
};
