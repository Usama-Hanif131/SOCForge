import { tableRef } from '../tableRef.js';

export default {
  id: 'dcount-vs-count',
  title: '8. count() vs. dcount() — Two Very Different Questions',
  estimated_minutes: 18,
  tables: [tableRef('SigninLogs'), tableRef('SecurityEvent')],
  steps: [
    {
      title: 'count() answers "how many events." dcount() answers "how many different things."',
      explanation:
        'count() counts every row in a group, including duplicates — if the same account fails to sign in ten times, that\'s 10 toward count(). dcount() instead counts DISTINCT values of some other column within the group — ten failed sign-ins from the same account is still just 1 toward dcount(UserPrincipalName). Confusing these two is one of the most common real mistakes analysts make when building a detection, because the two questions look similar in English but describe opposite attacker behaviors.',
      syntax: 'summarize count()\nsummarize dcount(SomeColumn)',
      example_query: 'SigninLogs\n| where ResultType != 0\n| summarize FailedAttempts = count() by IPAddress',
      example_note: 'Total failed attempts per IP — high here could mean one determined attacker hammering one account, OR many different accounts each failing once. count() alone can\'t tell you which.',
    },
    {
      title: 'Password spray: many accounts, low count each — dcount is the signal',
      explanation:
        'A password spray deliberately tries each account only once or twice (to avoid tripping per-account lockout thresholds) but reaches for MANY accounts from one source. The tell isn\'t "lots of failed attempts" — it\'s "lots of DIFFERENT accounts touched," which is exactly what dcount(TargetUserName/UserPrincipalName) by source measures.',
      syntax: 'summarize DistinctAccounts = dcount(UserPrincipalName) by IPAddress\n| where DistinctAccounts > threshold',
      example_query: 'SigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > 4',
      example_note: 'IPs that failed sign-in against more than 4 distinct accounts — the fan-out shape of a spray, regardless of how many total attempts each individual account got.',
    },
    {
      title: 'Brute force: one account, high count — plain count is the signal',
      explanation:
        'A brute force attack is the opposite shape: many attempts concentrated against ONE account, from one source. Here dcount(TargetUserName) by IPAddress would just show 1 for the attacker\'s IP — completely unremarkable. The real signal is a high raw count() of attempts against that single account.',
      syntax: 'summarize Attempts = count() by TargetUserName, IpAddress\n| where Attempts > threshold',
      example_query: 'SecurityEvent\n| where EventID == 4625\n| summarize Attempts = count() by TargetUserName, IpAddress\n| where Attempts > 10',
      example_note: 'Account/IP pairs with more than 10 failed attempts — the concentrated-hammering shape of a brute force, distinct from a spray\'s wide-but-shallow pattern.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt:
        'In SigninLogs, find any source IP with failed sign-ins (ResultType != 0) against more than 4 distinct accounts — the password-spray fan-out pattern.',
      hint: 'dcount(UserPrincipalName) by IPAddress, then a follow-up where on the aggregated count.',
      solution: 'SigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > 4',
      solutionExplanation:
        'dcount(UserPrincipalName) is what makes this a spray detection instead of a generic failure-count — it specifically measures how many different accounts one IP touched, which is the fan-out a spray produces.',
      checks: [
        { label: 'Filters failed sign-ins', test: (q) => q.includes('resulttype') },
        { label: 'Uses dcount()', test: (q) => /dcount\s*\(/.test(q) },
        { label: 'Groups by IPAddress', test: (q) => /\bby\b/.test(q) && q.includes('ipaddress') },
        { label: 'Applies a numeric threshold on the aggregated count', test: (q) => /[<>]=?\s*\d/.test(q) },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'In SecurityEvent, find any (TargetUserName, IpAddress) pair with more than 10 failed logon attempts (EventID 4625) — the brute-force concentrated-hammering pattern.',
      hint: 'This time it\'s a plain count() — the signal is volume against ONE account, not a spread across many.',
      solution: 'SecurityEvent\n| where EventID == 4625\n| summarize Attempts = count() by TargetUserName, IpAddress\n| where Attempts > 10',
      solutionExplanation:
        'Notice this uses count(), not dcount() — a brute force doesn\'t spread across accounts, so a distinct-count would hide it. Volume against one specific target is the whole signal here.',
      checks: [
        { label: 'Filters EventID 4625', test: (q) => q.includes('4625') },
        { label: 'Uses count() (not dcount)', test: (q) => /\bcount\s*\(/.test(q) },
        { label: 'Groups by TargetUserName and IpAddress', test: (q) => /\bby\b/.test(q) && q.includes('targetusername') && q.includes('ipaddress') },
        { label: 'Applies a numeric threshold', test: (q) => /[<>]=?\s*\d/.test(q) },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'In SigninLogs, compute BOTH a total failed-attempt count() AND a distinct-account dcount(UserPrincipalName), by IPAddress, in the same summarize — so you can see the contrast between the two metrics side by side for every IP.',
      hint: 'summarize can compute more than one aggregate at once, comma-separated: Alias1 = count(), Alias2 = dcount(Column) by GroupColumn.',
      solution: 'SigninLogs\n| where ResultType != 0\n| summarize TotalAttempts = count(), DistinctAccounts = dcount(UserPrincipalName) by IPAddress',
      solutionExplanation:
        'With both metrics side by side, the spray IP shows up as roughly "8 attempts, 8 distinct accounts" (nearly a 1:1 ratio — wide and shallow), while a hypothetical brute-force IP would instead show "many attempts, 1 distinct account" (narrow and deep). Seeing both numbers together is how you\'d tell the two attack shapes apart from the same table without needing to already know which one you\'re looking for.',
      checks: [
        { label: 'Filters failed sign-ins', test: (q) => q.includes('resulttype') },
        { label: 'Computes a count() aggregate', test: (q) => /\bcount\s*\(/.test(q) },
        { label: 'Computes a dcount() aggregate in the same summarize', test: (q) => /dcount\s*\(/.test(q) },
        { label: 'Groups by IPAddress', test: (q) => /\bby\b/.test(q) && q.includes('ipaddress') },
      ],
    },
  ],
};
