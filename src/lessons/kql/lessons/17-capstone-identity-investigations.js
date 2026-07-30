import { tableRef } from '../tableRef.js';

export default {
  id: 'capstone-identity-investigations',
  title: '17. Capstone: Identity & Access Investigations',
  estimated_minutes: 25,
  table: tableRef('SigninLogs'),
  steps: [
    {
      title: 'Combining what you\'ve learned: building a query incrementally',
      explanation:
        'Real analysts almost never write a big detection query top-to-bottom in one pass. They build it one pipe stage at a time, checking the result after each addition — filter, check; aggregate, check; threshold, check. This capstone walks through that exact process for two real identity-based detections, both against SigninLogs: password spray (you\'ve seen this shape before) and impossible travel (new).',
      syntax: '-- build incrementally, verifying at each stage --',
      example_query: 'SigninLogs\n| where ResultType != 0',
      example_note: 'Stage 1: just the failures. Before adding anything else, look at this result — does it look like what you expect?',
    },
    {
      title: 'Impossible travel: the concept',
      explanation:
        'A single account signing in from two geographically distant locations within a window too short for real travel is a strong compromise signal — someone else has the credentials and is using them from a different location while the legitimate user is also active. Detecting the EXACT travel-time math is genuinely advanced KQL (comparing consecutive sign-ins per user), but a solid, realistic approximation is: within a short rolling time bucket, did this account sign in from more than one distinct country?',
      syntax: 'summarize dcount(CountryOrRegion) by UserPrincipalName, bin(TimeGenerated, 1h)',
      example_query: 'SigninLogs\n| summarize DistinctCountries = dcount(CountryOrRegion) by UserPrincipalName, bin(TimeGenerated, 1h)',
      example_note: 'One row per user per hour-bucket, with a count of how many distinct countries they signed in from during that hour. Almost every row will show 1 — that\'s the normal case.',
    },
    {
      title: 'Add the threshold last, once the shape looks right',
      explanation:
        'Only after confirming the previous stage\'s output looks sensible do you add the final filter — this is the same "build, verify, narrow" discipline from the very first lesson, just applied to a more advanced query.',
      syntax: '... | where DistinctCountries > 1',
      example_query: 'SigninLogs\n| summarize DistinctCountries = dcount(CountryOrRegion) by UserPrincipalName, bin(TimeGenerated, 1h)\n| where DistinctCountries > 1',
      example_note: 'Now only the genuinely anomalous hour-buckets remain — an account that signed in from more than one country within the same hour.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt:
        'Build the password-spray detection from scratch, one stage at a time: filter to failed sign-ins, then count distinct accounts touched per IP, then keep only IPs above 4 distinct accounts.',
      hint: 'This is the same detection from the dcount lesson — the point here is building it as muscle memory without looking back.',
      solution: 'SigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > 4',
      solutionExplanation: 'Three stages, each one a deliberate, checkable step: narrow to failures, aggregate into a per-IP shape, then threshold the aggregate.',
      checks: [
        { label: 'Filters failed sign-ins', test: (q) => q.includes('resulttype') },
        { label: 'Uses dcount() by IPAddress', test: (q) => /dcount\s*\(/.test(q) && q.includes('ipaddress') },
        { label: 'Applies a numeric threshold', test: (q) => /[<>]=?\s*\d/.test(q) },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'Build the impossible-travel detection: bucket SigninLogs into 1-hour windows per user, count distinct CountryOrRegion values in each bucket, and keep only buckets with more than 1 distinct country.',
      hint: 'summarize dcount(CountryOrRegion) by UserPrincipalName, bin(TimeGenerated, 1h), then a follow-up where.',
      solution: 'SigninLogs\n| summarize DistinctCountries = dcount(CountryOrRegion) by UserPrincipalName, bin(TimeGenerated, 1h)\n| where DistinctCountries > 1',
      solutionExplanation:
        'This isolates the exact account that signed in from two different countries within the same hour — a strong compromise indicator, found without needing to already know which account or which hour to look at.',
      checks: [
        { label: 'Uses dcount(CountryOrRegion)', test: (q) => /dcount\s*\(\s*countryorregion\s*\)/.test(q) },
        { label: 'Groups by UserPrincipalName and bin(TimeGenerated, ...)', test: (q) => q.includes('userprincipalname') && /bin\s*\(\s*timegenerated/.test(q) },
        { label: 'Filters the aggregated count above 1', test: (q) => /[<>]=?\s*1\b/.test(q) },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'Combine both detections into one investigative session: using let, name a SprayThreshold = 4, then run the spray detection followed (as a second, separate query in your head — write just the spray part) using that named threshold.',
      hint: 'let SprayThreshold = 4; then the same 3-stage spray query, referencing SprayThreshold instead of a bare 4.',
      solution: 'let SprayThreshold = 4;\nSigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > SprayThreshold',
      solutionExplanation:
        'This is what a real, maintained hunting query looks like in practice — named thresholds, built in verifiable stages, ready to be tuned or reused without hunting through the query for a bare number.',
      checks: [
        { label: 'Declares a let SprayThreshold binding', test: (q) => /\blet\s+sprayThreshold\s*=/i.test(q) },
        { label: 'Uses dcount() by IPAddress', test: (q) => /dcount\s*\(/.test(q) && q.includes('ipaddress') },
        { label: 'Filters using the named threshold', test: (q) => /where\s+\w+\s*>\s*sprayThreshold/i.test(q) },
      ],
    },
  ],
};
