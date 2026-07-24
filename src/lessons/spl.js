// SPL (Splunk Search Processing Language) track. Index/sourcetype naming and
// field conventions here follow real, documented Splunk practice: the
// Splunk Add-on for Microsoft Windows (index=wineventlog,
// sourcetype=WinEventLog:Security), Splunk's Common Information Model (CIM)
// Authentication data model field names (user, src, action), and the
// o365:reporting:messagetrace sourcetype/field convention already used in
// this app's Phishing Attachment scenario lab.

const winEventRows = [
  { _time: '2026-07-20T08:01:12Z', EventCode: 4624, ComputerName: 'DC01.corp.local', user: 'a.silva', Logon_Type: 3, src_ip: '10.10.10.41' },
  { _time: '2026-07-20T08:03:45Z', EventCode: 4625, ComputerName: 'DC01.corp.local', user: 'r.chen', Logon_Type: 3, src_ip: '203.0.113.55' },
  { _time: '2026-07-20T08:03:58Z', EventCode: 4625, ComputerName: 'DC01.corp.local', user: 't.nguyen', Logon_Type: 3, src_ip: '203.0.113.55' },
  { _time: '2026-07-20T08:04:10Z', EventCode: 4625, ComputerName: 'DC01.corp.local', user: 'j.park', Logon_Type: 3, src_ip: '203.0.113.55' },
  { _time: '2026-07-20T08:04:31Z', EventCode: 4625, ComputerName: 'DC01.corp.local', user: 'm.reyes', Logon_Type: 3, src_ip: '203.0.113.55' },
  { _time: '2026-07-20T08:04:52Z', EventCode: 4625, ComputerName: 'DC01.corp.local', user: 'd.foster', Logon_Type: 3, src_ip: '203.0.113.55' },
  { _time: '2026-07-20T08:10:02Z', EventCode: 4672, ComputerName: 'WS-12.corp.local', user: 'a.silva', Logon_Type: 3, src_ip: '10.10.10.41' },
  { _time: '2026-07-20T09:15:20Z', EventCode: 4625, ComputerName: 'DC01.corp.local', user: 'svc_backup', Logon_Type: 3, src_ip: '10.10.10.47' },
];

const authCimRows = [
  { _time: '2026-07-21T06:58:03Z', user: 'r.chen', src: '198.51.100.24', dest: 'vpn-gw01', action: 'failure', app: 'cisco:asa:vpn' },
  { _time: '2026-07-21T06:59:11Z', user: 't.nguyen', src: '198.51.100.24', dest: 'vpn-gw01', action: 'failure', app: 'cisco:asa:vpn' },
  { _time: '2026-07-21T07:00:47Z', user: 'j.park', src: '198.51.100.24', dest: 'vpn-gw01', action: 'failure', app: 'cisco:asa:vpn' },
  { _time: '2026-07-21T07:02:30Z', user: 'm.reyes', src: '198.51.100.24', dest: 'vpn-gw01', action: 'failure', app: 'cisco:asa:vpn' },
  { _time: '2026-07-21T07:04:02Z', user: 'd.foster', src: '198.51.100.24', dest: 'vpn-gw01', action: 'failure', app: 'cisco:asa:vpn' },
  { _time: '2026-07-21T07:05:40Z', user: 'a.silva', src: '10.10.10.41', dest: 'vpn-gw01', action: 'success', app: 'cisco:asa:vpn' },
  { _time: '2026-07-21T07:10:15Z', user: 'r.chen', src: '10.10.10.55', dest: 'okta', action: 'success', app: 'okta' },
];

const emailRows = [
  { _time: '2026-07-22T09:10:00Z', src_user: 'billing@global-freight-track.com', recipient: 'ap1@corp.local', subject: 'Shipment Delay Notice #7732', file_hash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { _time: '2026-07-22T09:10:32Z', src_user: 'billing@global-freight-track.com', recipient: 'ap2@corp.local', subject: 'URGENT: Shipment Delay #7732', file_hash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { _time: '2026-07-22T09:11:04Z', src_user: 'billing@global-freight-track.com', recipient: 'ap3@corp.local', subject: 'Re: Shipment Delay Notice', file_hash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { _time: '2026-07-22T09:11:40Z', src_user: 'billing@global-freight-track.com', recipient: 'finance-lead@corp.local', subject: 'Shipment Delay Notice #7732', file_hash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { _time: '2026-07-22T09:12:15Z', src_user: 'billing@global-freight-track.com', recipient: 'ap4@corp.local', subject: 'Delay #7732 - Action Required', file_hash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { _time: '2026-07-22T09:12:51Z', src_user: 'billing@global-freight-track.com', recipient: 'ap5@corp.local', subject: 'Shipment Delay Notice #7732', file_hash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { _time: '2026-07-22T08:00:00Z', src_user: 'accounts@real-vendor.com', recipient: 'ap1@corp.local', subject: 'Monthly Statement', file_hash: 'clean0000000000000000000000000000000000000000000000000000000' },
];

export default {
  id: 'spl',
  name: 'SPL',
  platform: 'Splunk',
  description: 'Splunk\'s Search Processing Language — index/sourcetype-based search, piped into stats and eval, the industry-standard query surface for one of the most widely deployed SIEMs.',
  lessons: [
    {
      id: 'wineventlog-basics',
      title: 'index=wineventlog — Windows Security Auditing in Splunk',
      estimated_minutes: 15,
      table: {
        name: 'index=wineventlog sourcetype=WinEventLog:Security',
        description: 'The real index/sourcetype convention used by the Splunk Add-on for Microsoft Windows to ingest Windows Security event log data — the direct Splunk analog of Sentinel\'s SecurityEvent table.',
        fields: [
          { name: '_time', type: 'timestamp', description: 'Splunk\'s internal event timestamp field — every event has one.' },
          { name: 'EventCode', type: 'number', description: 'Windows Security event ID: 4624 (logon success), 4625 (logon failure), 4672 (admin privileges assigned).' },
          { name: 'ComputerName', type: 'string', description: 'The machine that generated the event.' },
          { name: 'user', type: 'string', description: 'The account being authenticated.' },
          { name: 'Logon_Type', type: 'number', description: '2 = interactive, 3 = network, 10 = RDP.' },
          { name: 'src_ip', type: 'string', description: 'Source IP of the logon attempt.' },
        ],
        sample_rows: winEventRows,
      },
      steps: [
        {
          title: '1. Base search: index, sourcetype, and field=value',
          explanation: 'Every Splunk search starts by scoping to an index (a storage partition) and usually a sourcetype (a parsing format label). After that, field=value pairs are implicitly ANDed together — no keyword needed between them.',
          syntax: 'index=<index> sourcetype=<sourcetype> Field=value',
          example_query: 'index=wineventlog sourcetype="WinEventLog:Security" EventCode=4625',
          example_note: 'Returns failed logon events from the Windows Security sourcetype in the wineventlog index.',
        },
        {
          title: '2. Pipe into stats',
          explanation: 'The pipe ( | ) feeds search results into the next command, same concept as KQL. stats is Splunk\'s aggregation command — count by field groups rows and counts them.',
          syntax: '... | stats count by field1, field2',
          example_query: 'index=wineventlog sourcetype="WinEventLog:Security" EventCode=4625\n| stats count by user, src_ip',
          example_note: 'One row per user/src_ip pair with how many failed attempts occurred.',
        },
        {
          title: '3. Filter the aggregated result with where',
          explanation: 'Splunk\'s where command (distinct from the search-time field=value filters before the first pipe) operates on already-computed fields, including stats output — this is Splunk\'s equivalent of SQL\'s HAVING.',
          syntax: '... | stats count as Attempts by field | where Attempts > N',
          example_query: 'index=wineventlog sourcetype="WinEventLog:Security" EventCode=4625\n| stats count as Attempts by user\n| where Attempts > 10',
          example_note: 'Keeps only accounts with more than 10 failed attempts — a targeted brute-force shape.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Write an SPL search against index=wineventlog sourcetype=WinEventLog:Security that returns only failed logon events (EventCode 4625).',
          rows: winEventRows,
          hint: 'index=wineventlog sourcetype="WinEventLog:Security" followed by EventCode=4625 — no pipe needed yet, these are all search-time filters.',
          solution: 'index=wineventlog sourcetype="WinEventLog:Security" EventCode=4625',
          solutionExplanation: 'Search-time filters before the first pipe are implicitly ANDed — this scopes straight to the index, sourcetype, and event code in one line.',
          checks: [
            { label: 'Scopes to index=wineventlog', test: (q) => q.includes('index=wineventlog') },
            { label: 'Scopes to the Windows Security sourcetype', test: (q) => q.includes('wineventlog:security') },
            { label: 'Filters on EventCode=4625', test: (q) => q.includes('eventcode') && q.includes('4625') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'One source IP (203.0.113.55) is hitting many accounts. Write a search that filters to failed logons (4625) from that IP and counts attempts grouped by user.',
          rows: winEventRows,
          hint: 'Add src_ip=203.0.113.55 to your base search, then pipe into stats count by user.',
          solution: 'index=wineventlog sourcetype="WinEventLog:Security" EventCode=4625 src_ip="203.0.113.55"\n| stats count as Attempts by user',
          solutionExplanation: 'stats count as Attempts by user gives you one row per targeted username with an attempt count — the fan-out pattern that identifies a spray.',
          checks: [
            { label: 'Filters on EventCode=4625', test: (q) => q.includes('4625') },
            { label: 'Filters on the source IP', test: (q) => q.includes('203.0.113.55') },
            { label: 'Uses stats count', test: (q) => q.includes('stats') && q.includes('count') },
            { label: 'Groups by user', test: (q) => /\bby\b/.test(q) && q.includes('user') },
          ],
        },
      ],
    },
    {
      id: 'cim-authentication',
      title: 'Authentication Data Model — Splunk CIM Normalization',
      estimated_minutes: 20,
      table: {
        name: 'CIM Authentication data model (tag=authentication)',
        description: 'Splunk\'s Common Information Model (CIM) is a real, documented Splunk add-on that normalizes many different vendor log formats (Windows, Cisco VPN, Okta, and more) into shared field names — so the same search works no matter which product actually generated the log.',
        fields: [
          { name: '_time', type: 'timestamp', description: 'Event timestamp.' },
          { name: 'user', type: 'string', description: 'CIM-normalized username, regardless of source vendor.' },
          { name: 'src', type: 'string', description: 'CIM-normalized source address (IP or hostname).' },
          { name: 'dest', type: 'string', description: 'CIM-normalized destination (the system being authenticated to).' },
          { name: 'action', type: 'string', description: 'CIM-normalized outcome: "success" or "failure", regardless of how the raw vendor log phrases it.' },
          { name: 'app', type: 'string', description: 'The originating technology, e.g. cisco:asa:vpn or okta.' },
        ],
        sample_rows: authCimRows,
      },
      steps: [
        {
          title: '1. Why normalization matters',
          explanation: 'A Cisco VPN concentrator, an on-prem Windows DC, and Okta all log "a login failed" completely differently in their raw formats. CIM field extraction maps all three into the same action=failure / user / src fields, so one search can cover all of them at once — this is a real, load-bearing part of how enterprise Splunk deployments work.',
          syntax: 'tag=authentication action=failure',
          example_query: 'tag=authentication action=failure',
          example_note: 'Returns failed authentication events from every CIM-compliant data source, not just one vendor.',
        },
        {
          title: '2. dc() for distinct counting',
          explanation: 'dc() is Splunk\'s distinct-count function — the same concept as KQL\'s dcount(). Distinguishing "many attempts, one account" from "few attempts, many accounts" is exactly what separates brute force from spray, in any language.',
          syntax: '... | stats dc(field) as Alias by groupfield',
          example_query: 'tag=authentication action=failure\n| stats dc(user) as FailedUsers by src',
          example_note: 'One row per source, with a distinct count of how many different accounts it failed against.',
        },
        {
          title: '3. Threshold with where',
          explanation: 'Same pattern as lesson 1 — pipe the aggregated stats output into where to apply a threshold.',
          syntax: '... | stats dc(field) as Alias by groupfield | where Alias > N',
          example_query: 'tag=authentication action=failure\n| stats dc(user) as FailedUsers by src\n| where FailedUsers > 4',
          example_note: 'Keeps only sources that failed against more than 4 distinct accounts.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Write a CIM-normalized search that returns only successful authentication events (action=success).',
          rows: authCimRows,
          hint: 'tag=authentication action=success — no vendor-specific field names needed.',
          solution: 'tag=authentication action=success',
          solutionExplanation: 'Because every row already went through CIM normalization, this one filter works whether the underlying event came from Cisco ASA, Okta, or anything else tagged authentication.',
          checks: [
            { label: 'Uses the authentication tag', test: (q) => q.includes('tag=authentication') || q.includes('tag =authentication') },
            { label: 'Filters on action=success', test: (q) => q.includes('action=success') || q.includes('action = success') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'Detect a spray pattern using the CIM fields: filter to failed authentication, count distinct users per source, and keep only sources touching more than 4 distinct accounts.',
          rows: authCimRows,
          hint: 'Same shape as the walkthrough: stats dc(user) as FailedUsers by src, then where FailedUsers > 4.',
          solution: 'tag=authentication action=failure\n| stats dc(user) as FailedUsers by src\n| where FailedUsers > 4',
          solutionExplanation: 'Because this search is written against CIM fields instead of Windows-specific ones, it would catch a spray against the VPN concentrator, Okta, or an on-prem DC without needing three separate searches.',
          checks: [
            { label: 'Filters on action=failure', test: (q) => q.includes('action=failure') || q.includes('action = failure') },
            { label: 'Uses dc()', test: (q) => /dc\s*\(/.test(q) },
            { label: 'Groups by src', test: (q) => /\bby\b/.test(q) && q.includes('src') },
            { label: 'Applies a numeric threshold', test: (q) => /[<>]=?\s*\d/.test(q) },
          ],
        },
      ],
    },
    {
      id: 'email-hash-pivot',
      title: 'o365:reporting:messagetrace — Email Investigation in Splunk',
      estimated_minutes: 15,
      table: {
        name: 'index=email sourcetype="o365:reporting:messagetrace"',
        description: 'The real Splunk sourcetype used by the Splunk Add-on for Microsoft Office 365 to ingest Exchange Online message trace data — the same sourcetype used by this app\'s Phishing Attachment scenario lab.',
        fields: [
          { name: '_time', type: 'timestamp', description: 'When the message was processed.' },
          { name: 'src_user', type: 'string', description: 'The sending address.' },
          { name: 'recipient', type: 'string', description: 'The receiving mailbox.' },
          { name: 'subject', type: 'string', description: 'Message subject line — varies across a campaign, so it\'s a weak pivot.' },
          { name: 'file_hash', type: 'string', description: 'SHA256 of any attachment — identical across every copy of the same payload, making it a strong pivot.' },
        ],
        sample_rows: emailRows,
      },
      steps: [
        {
          title: '1. Don\'t pivot on subject line',
          explanation: 'Real campaigns vary subject text per recipient or per wave specifically to dodge keyword filters. Notice the sample data: three different subject lines, one identical attachment.',
          syntax: 'index=email sourcetype="o365:reporting:messagetrace" file_hash="<hash>"',
          example_query: 'index=email sourcetype="o365:reporting:messagetrace" file_hash="9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456"',
          example_note: 'Every recipient of this exact payload, regardless of what subject line they individually received.',
        },
        {
          title: '2. Scope the campaign with stats dc()',
          explanation: 'Count distinct recipients per sender to size a campaign — a real vendor sends to one or two AP contacts; a bulk campaign fans out to many mailboxes fast.',
          syntax: '... | stats dc(recipient) as Recipients by src_user',
          example_query: 'index=email sourcetype="o365:reporting:messagetrace" file_hash="9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456"\n| stats dc(recipient) as Recipients by src_user',
          example_note: 'One row per sender with how many distinct mailboxes received the identical attachment.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Write a search returning every message carrying the attachment hash 9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456.',
          rows: emailRows,
          hint: 'index=email sourcetype="o365:reporting:messagetrace" file_hash="<the hash>"',
          solution: 'index=email sourcetype="o365:reporting:messagetrace" file_hash="9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456"',
          solutionExplanation: 'This returns 6 rows in the sample data — the campaign — while leaving out the unrelated clean vendor email that happens to share a recipient.',
          checks: [
            { label: 'Scopes to the email index/sourcetype', test: (q) => q.includes('o365:reporting:messagetrace') },
            { label: 'Filters on the exact attachment hash', test: (q) => q.includes('9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'Scope the campaign: filter to the malicious hash, then count distinct recipients grouped by sender.',
          rows: emailRows,
          hint: 'Pipe your hash-filtered search into stats dc(recipient) as Recipients by src_user.',
          solution: 'index=email sourcetype="o365:reporting:messagetrace" file_hash="9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456"\n| stats dc(recipient) as Recipients by src_user',
          solutionExplanation: 'This produces one row: billing@global-freight-track.com with Recipients=6 — a clean, single-line answer to "how big is this campaign?"',
          checks: [
            { label: 'Filters on the attachment hash', test: (q) => q.includes('9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456') },
            { label: 'Uses dc(recipient)', test: (q) => /dc\s*\(\s*recipient\s*\)/.test(q) },
            { label: 'Groups by src_user', test: (q) => /\bby\b/.test(q) && q.includes('src_user') },
          ],
        },
      ],
    },
  ],
};
