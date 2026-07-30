import { tableRef } from '../tableRef.js';

export default {
  id: 'joins',
  title: '15. join — Correlating Across Tables',
  estimated_minutes: 20,
  tables: [tableRef('EmailEvents'), tableRef('EmailAttachmentInfo'), tableRef('DeviceNetworkEvents'), tableRef('ThreatIntelIndicators')],
  steps: [
    {
      title: 'Real investigations rarely live in one table',
      explanation:
        'Everything so far has queried one table at a time. But a phishing email\'s attachment details live in EmailAttachmentInfo, not EmailEvents; whether a contacted IP is known-malicious lives in ThreatIntelIndicators, not DeviceNetworkEvents. join is how you combine matching rows from two tables into one, based on a shared column — the same concept as a SQL join, expressed as its own pipe stage.',
      syntax: 'LeftTable | join kind=inner (RightTable) on SharedColumn',
      example_query: 'EmailEvents\n| join kind=inner (EmailAttachmentInfo) on NetworkMessageId',
      example_note: 'Every row is now a merged combination of an email and one of its attachments, matched where both tables share the same NetworkMessageId.',
    },
    {
      title: 'kind=inner: only rows that matched on both sides survive',
      explanation:
        'inner is the default and the strictest kind — if a left-table row has no match in the right table (or vice versa), it\'s dropped entirely. Use this when you specifically only care about entities present in BOTH tables — an email that had an attachment, not every email.',
      syntax: 'join kind=inner (RightTable) on Column',
      example_query: 'EmailEvents\n| join kind=inner (EmailAttachmentInfo) on NetworkMessageId\n| where SHA256 == "221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f"',
      example_note: 'Finds the specific email that delivered this exact attachment hash — the join gets you from "email metadata" to "attachment detail" in one step.',
    },
    {
      title: 'kind=leftouter: keep every left row, matched where possible',
      explanation:
        'leftouter keeps every row from the left table regardless of whether a match exists on the right — when there\'s no match, the right table\'s columns just come back empty. Use this when the left table is your primary population and the right table is enrichment you want IF it exists, not a requirement.',
      syntax: 'join kind=leftouter (RightTable) on Column',
      example_query: 'DeviceNetworkEvents\n| join kind=leftouter (ThreatIntelIndicators) on $left.RemoteIP == $right.IndicatorValue',
      example_note: 'Every network connection is kept — most will have no threat-intel match (and that\'s fine), but any that do will show the matched indicator\'s details alongside the connection.',
    },
    {
      title: 'kind=leftanti: keep ONLY the left rows with no match — a "did NOT happen" check',
      explanation:
        'leftanti is the opposite of inner: it returns left-table rows that have NO corresponding row in the right table, and nothing from the right table itself. This is KQL\'s idiomatic way to express "show me X that did NOT have a matching Y" — a very common real question ("accounts that requested a Kerberos ticket but never actually logged on," "hosts that never checked in with EDR").',
      syntax: 'join kind=leftanti (RightTable) on Column',
      example_query: 'DeviceNetworkEvents\n| join kind=leftanti (ThreatIntelIndicators) on $left.RemoteIP == $right.IndicatorValue',
      example_note: 'Every connection whose destination IP is NOT a known threat-intel indicator — the "clean" traffic, useful as a baseline or to shrink a haystack before hunting elsewhere.',
    },
    {
      title: 'on: naming which column ties the two tables together',
      explanation:
        'When both tables use the exact same column name, on ColumnName alone works. When they use different names for the same concept (RemoteIP vs. IndicatorValue), spell out $left.Column == $right.Column explicitly so KQL knows which side each name belongs to.',
      syntax: 'on SharedColumnName\non $left.LeftColumn == $right.RightColumn',
      example_query: 'EmailEvents\n| join kind=inner (EmailUrlInfo) on NetworkMessageId',
      example_note: 'Both tables genuinely have a column called NetworkMessageId, so the short form is all that\'s needed here.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt:
        'Join EmailEvents to EmailAttachmentInfo on NetworkMessageId (kind=inner), then filter to the specific attachment hash 221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f.',
      hint: 'Both tables share NetworkMessageId directly, so the short on ColumnName form works.',
      solution: 'EmailEvents\n| join kind=inner (EmailAttachmentInfo) on NetworkMessageId\n| where SHA256 == "221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f"',
      solutionExplanation: 'The join pulls attachment detail (including SHA256) onto each email row, so filtering by hash after the join finds the exact email that delivered it.',
      checks: [
        { label: 'References EmailEvents', test: (q) => q.includes('emailevents') },
        { label: 'Uses join kind=inner on EmailAttachmentInfo', test: (q) => /join\s+kind\s*=\s*inner/.test(q) && q.includes('emailattachmentinfo') },
        { label: 'Joins on NetworkMessageId', test: (q) => q.includes('networkmessageid') },
        { label: 'Filters on the specific SHA256 hash', test: (q) => q.includes('221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f') },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'Using kind=inner, join DeviceNetworkEvents to ThreatIntelIndicators to find every connection whose RemoteIP matches a known-bad IndicatorValue.',
      hint: 'The two columns have different names, so spell out $left.RemoteIP == $right.IndicatorValue.',
      solution: 'DeviceNetworkEvents\n| join kind=inner (ThreatIntelIndicators) on $left.RemoteIP == $right.IndicatorValue',
      solutionExplanation: 'This is exactly the "did anything in my environment touch a known-bad indicator" question threat-intel correlation is for — only connections with a genuine match survive an inner join.',
      checks: [
        { label: 'References DeviceNetworkEvents', test: (q) => q.includes('devicenetworkevents') },
        { label: 'Uses join kind=inner on ThreatIntelIndicators', test: (q) => /join\s+kind\s*=\s*inner/.test(q) && q.includes('threatintelindicators') },
        { label: 'Joins on RemoteIP / IndicatorValue', test: (q) => q.includes('remoteip') && q.includes('indicatorvalue') },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'Using kind=leftanti, find every DeviceNetworkEvents connection whose RemoteIP does NOT appear anywhere in ThreatIntelIndicators.',
      hint: 'Same join shape as ex2, different kind — leftanti keeps only the unmatched left rows.',
      solution: 'DeviceNetworkEvents\n| join kind=leftanti (ThreatIntelIndicators) on $left.RemoteIP == $right.IndicatorValue',
      solutionExplanation: 'leftanti flips the question around: instead of "what matched," it answers "what definitely didn\'t" — the bulk of ordinary, clean traffic.',
      checks: [
        { label: 'Uses join kind=leftanti', test: (q) => /join\s+kind\s*=\s*leftanti/.test(q) },
        { label: 'Joins on RemoteIP / IndicatorValue', test: (q) => q.includes('remoteip') && q.includes('indicatorvalue') },
      ],
    },
  ],
};
