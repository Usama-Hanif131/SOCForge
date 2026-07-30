import { tableRef } from '../tableRef.js';

export default {
  id: 'capstone-threat-intel-hunt',
  title: '20. Capstone: Threat Intel Correlation & the Full Hunting Query',
  estimated_minutes: 30,
  tables: [tableRef('ThreatIntelIndicators'), tableRef('EmailUrlInfo'), tableRef('DeviceNetworkEvents')],
  steps: [
    {
      title: 'Threat intel is almost always a join target, never a starting point',
      explanation:
        'ThreatIntelIndicators is a catalog of known-bad IPs, domains, and hashes — on its own it doesn\'t tell you anything happened in YOUR environment. Its value comes entirely from joining it against your real telemetry to answer "did anything I actually own touch one of these indicators." This is the single most common real use of join in a production SOC.',
      syntax: 'YourTable | join kind=inner (ThreatIntelIndicators) on $left.Column == $right.IndicatorValue',
      example_query: 'EmailUrlInfo\n| join kind=inner (ThreatIntelIndicators) on $left.UrlDomain == $right.IndicatorValue',
      example_note: 'Every URL in your email traffic that matches a known-bad domain, with the threat-intel context (ThreatType, confidence, source) merged right onto the row.',
    },
    {
      title: 'Combine the join with everything else you know: aggregate the confirmed hits',
      explanation:
        'A single matched row is a data point; a summarize afterward turns matched rows into the same kind of actionable pattern you\'ve been building the whole curriculum toward — here, confirming a phishing campaign is both intel-matched AND wide-reaching.',
      syntax: 'join ... | summarize dcount(RecipientColumn) by DomainColumn',
      example_query: 'EmailUrlInfo\n| join kind=inner (ThreatIntelIndicators) on $left.UrlDomain == $right.IndicatorValue\n| summarize AffectedRecipients = dcount(RecipientEmailAddress) by UrlDomain',
      example_note: 'One row per intel-confirmed malicious domain, with a count of how many distinct recipients it actually reached — the join proves it\'s known-bad, the aggregate proves it\'s not a one-off.',
    },
    {
      title: 'The full pattern: let + join + summarize + a final threshold',
      explanation:
        'This is what a genuinely production-grade hunting query looks like — every technique from this entire curriculum, combined, each stage still individually simple and verifiable. Notice nothing here is new syntax; it\'s the same building blocks from every earlier lesson, just assembled in service of one real question.',
      syntax: 'let Threshold = N;\nTable\n| join kind=inner (OtherTable) on ...\n| summarize Alias = aggregate(...) by ...\n| where Alias > Threshold',
      example_query: 'let MinRecipients = 3;\nEmailUrlInfo\n| join kind=inner (ThreatIntelIndicators) on $left.UrlDomain == $right.IndicatorValue\n| summarize AffectedRecipients = dcount(RecipientEmailAddress) by UrlDomain\n| where AffectedRecipients > MinRecipients',
      example_note: 'A named threshold, a threat-intel join, an aggregation, and a final filter — four lessons\' worth of concepts in one query that answers a genuinely hard question: "which intel-confirmed malicious domains reached more than a handful of people."',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'Look up "micros0ft-verify.com" directly in ThreatIntelIndicators to confirm it\'s a known indicator.',
      hint: 'where IndicatorValue == "...".',
      solution: 'ThreatIntelIndicators\n| where IndicatorValue == "micros0ft-verify.com"',
      solutionExplanation: 'Confirms this domain is already known-bad, with its ThreatType and confidence score — before you even look at whether it touched your environment.',
      checks: [
        { label: 'References ThreatIntelIndicators', test: (q) => q.includes('threatintelindicators') },
        { label: 'Filters IndicatorValue for the domain', test: (q) => q.includes('indicatorvalue') && q.includes('micros0ft-verify.com') },
      ],
    },
    {
      id: 'ex2',
      prompt: 'Join EmailUrlInfo to ThreatIntelIndicators (kind=inner) on UrlDomain/IndicatorValue to find every email URL matching a known-bad domain.',
      hint: 'The two column names differ, so use $left.UrlDomain == $right.IndicatorValue.',
      solution: 'EmailUrlInfo\n| join kind=inner (ThreatIntelIndicators) on $left.UrlDomain == $right.IndicatorValue',
      solutionExplanation: 'This is the core threat-intel correlation move — every URL sent to anyone in the org that also happens to be a known-bad domain.',
      checks: [
        { label: 'References EmailUrlInfo', test: (q) => q.includes('emailurlinfo') },
        { label: 'Uses join kind=inner on ThreatIntelIndicators', test: (q) => /join\s+kind\s*=\s*inner/.test(q) && q.includes('threatintelindicators') },
        { label: 'Joins on UrlDomain / IndicatorValue', test: (q) => q.includes('urldomain') && q.includes('indicatorvalue') },
      ],
    },
    {
      id: 'ex3',
      prompt:
        'Extend ex2: after the join, summarize how many distinct recipients (dcount) each matched UrlDomain reached.',
      hint: 'join ... | summarize Alias = dcount(RecipientEmailAddress) by UrlDomain.',
      solution: 'EmailUrlInfo\n| join kind=inner (ThreatIntelIndicators) on $left.UrlDomain == $right.IndicatorValue\n| summarize AffectedRecipients = dcount(RecipientEmailAddress) by UrlDomain',
      solutionExplanation: 'Now each intel-confirmed domain has a real blast-radius number attached — not just "this is known-bad" but "and it reached this many people."',
      checks: [
        { label: 'Uses join kind=inner on ThreatIntelIndicators', test: (q) => /join\s+kind\s*=\s*inner/.test(q) && q.includes('threatintelindicators') },
        { label: 'Uses dcount(RecipientEmailAddress) by UrlDomain', test: (q) => /dcount\s*\(\s*recipientemailaddress/.test(q) && q.includes('urldomain') },
      ],
    },
    {
      id: 'ex4',
      prompt:
        'Bring it all together: using let MinRecipients = 3, extend ex3 with a final where that keeps only intel-confirmed domains reaching more than MinRecipients distinct people.',
      hint: 'let first, then the same join + summarize from ex3, then a where on the named threshold.',
      solution: 'let MinRecipients = 3;\nEmailUrlInfo\n| join kind=inner (ThreatIntelIndicators) on $left.UrlDomain == $right.IndicatorValue\n| summarize AffectedRecipients = dcount(RecipientEmailAddress) by UrlDomain\n| where AffectedRecipients > MinRecipients',
      solutionExplanation:
        'This is the capstone of the whole curriculum: a named, tunable threshold; a cross-table threat-intel correlation; an aggregation; and a final filter — every concept from every lesson, working together in one real, production-shaped hunting query.',
      checks: [
        { label: 'Declares a let MinRecipients binding', test: (q) => /\blet\s+minRecipients\s*=/i.test(q) },
        { label: 'Uses join kind=inner on ThreatIntelIndicators', test: (q) => /join\s+kind\s*=\s*inner/.test(q) && q.includes('threatintelindicators') },
        { label: 'Uses dcount(RecipientEmailAddress) by UrlDomain', test: (q) => /dcount\s*\(\s*recipientemailaddress/.test(q) && q.includes('urldomain') },
        { label: 'Filters using the named threshold', test: (q) => /where\s+\w+\s*>\s*minRecipients/i.test(q) },
      ],
    },
  ],
};
