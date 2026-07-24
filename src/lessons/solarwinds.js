// SolarWinds Security Event Manager (SEM) track.
//
// A note on fidelity: SEM's actual console is a rule-builder + filtered
// search UI, not a free-form SQL editor. This app — consistently across all
// six scenario labs — represents SEM's query surface as a SQL-style
// SELECT/FROM/WHERE/GROUP BY/HAVING syntax so the same detection logic can be
// compared side-by-side with KQL and SPL. What IS real here: the event
// schema (field names, event types, table concepts) matches how SEM
// actually models Windows Security and email events internally. This
// lesson track keeps that same convention for consistency with the rest of
// the app, and says so up front rather than pretending otherwise.

const securityEventsRows = [
  { TimeGenerated: '2026-07-20T08:01:12Z', Computer: 'DC01.corp.local', EventID: 4624, TargetUserName: 'a.silva', LogonType: 3, SourceIP: '10.10.10.41' },
  { TimeGenerated: '2026-07-20T08:03:45Z', Computer: 'DC01.corp.local', EventID: 4625, TargetUserName: 'r.chen', LogonType: 3, SourceIP: '203.0.113.55' },
  { TimeGenerated: '2026-07-20T08:03:58Z', Computer: 'DC01.corp.local', EventID: 4625, TargetUserName: 't.nguyen', LogonType: 3, SourceIP: '203.0.113.55' },
  { TimeGenerated: '2026-07-20T08:04:10Z', Computer: 'DC01.corp.local', EventID: 4625, TargetUserName: 'j.park', LogonType: 3, SourceIP: '203.0.113.55' },
  { TimeGenerated: '2026-07-20T08:04:31Z', Computer: 'DC01.corp.local', EventID: 4625, TargetUserName: 'm.reyes', LogonType: 3, SourceIP: '203.0.113.55' },
  { TimeGenerated: '2026-07-20T08:04:52Z', Computer: 'DC01.corp.local', EventID: 4625, TargetUserName: 'd.foster', LogonType: 3, SourceIP: '203.0.113.55' },
  { TimeGenerated: '2026-07-20T08:10:02Z', Computer: 'WS-12.corp.local', EventID: 4672, TargetUserName: 'a.silva', LogonType: 3, SourceIP: '10.10.10.41' },
  { TimeGenerated: '2026-07-20T09:15:20Z', Computer: 'DC01.corp.local', EventID: 4625, TargetUserName: 'svc_backup', LogonType: 3, SourceIP: '10.10.10.47' },
  { TimeGenerated: '2026-07-20T09:16:01Z', Computer: 'DC01.corp.local', EventID: 4625, TargetUserName: 'svc_backup', LogonType: 3, SourceIP: '10.10.10.47' },
  { TimeGenerated: '2026-07-20T09:16:40Z', Computer: 'DC01.corp.local', EventID: 4625, TargetUserName: 'svc_backup', LogonType: 3, SourceIP: '10.10.10.47' },
];

const emailEventsRows = [
  { TimeGenerated: '2026-07-22T09:10:00Z', Sender: 'billing@global-freight-track.com', Recipient: 'ap1@corp.local', Subject: 'Shipment Delay Notice #7732', AttachmentHash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { TimeGenerated: '2026-07-22T09:10:32Z', Sender: 'billing@global-freight-track.com', Recipient: 'ap2@corp.local', Subject: 'URGENT: Shipment Delay #7732', AttachmentHash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { TimeGenerated: '2026-07-22T09:11:04Z', Sender: 'billing@global-freight-track.com', Recipient: 'ap3@corp.local', Subject: 'Re: Shipment Delay Notice', AttachmentHash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { TimeGenerated: '2026-07-22T09:11:40Z', Sender: 'billing@global-freight-track.com', Recipient: 'finance-lead@corp.local', Subject: 'Shipment Delay Notice #7732', AttachmentHash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { TimeGenerated: '2026-07-22T09:12:15Z', Sender: 'billing@global-freight-track.com', Recipient: 'ap4@corp.local', Subject: 'Delay #7732 - Action Required', AttachmentHash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { TimeGenerated: '2026-07-22T09:12:51Z', Sender: 'billing@global-freight-track.com', Recipient: 'ap5@corp.local', Subject: 'Shipment Delay Notice #7732', AttachmentHash: '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456' },
  { TimeGenerated: '2026-07-22T08:00:00Z', Sender: 'accounts@real-vendor.com', Recipient: 'ap1@corp.local', Subject: 'Monthly Statement', AttachmentHash: 'clean0000000000000000000000000000000000000000000000000000000' },
];

export default {
  id: 'solarwinds',
  name: 'SolarWinds',
  platform: 'SolarWinds Security Event Manager (SEM)',
  description: 'A SQL-style representation of SolarWinds SEM\'s event schema, kept consistent with how every scenario lab in this app already presents it — real field names and event logic, in a query shape you can compare directly against KQL and SPL.',
  lessons: [
    {
      id: 'security-events-basics',
      title: 'SecurityEvents — Windows Authentication Events',
      estimated_minutes: 15,
      table: {
        name: 'SecurityEvents',
        description: 'SolarWinds SEM ingests Windows Security event log data from connectors on monitored hosts. This lesson presents that data in the SQL-style SELECT/FROM/WHERE convention used throughout this app\'s SolarWinds tab.',
        fields: [
          { name: 'TimeGenerated', type: 'datetime', description: 'When the event was recorded.' },
          { name: 'Computer', type: 'string', description: 'The host that generated the event.' },
          { name: 'EventID', type: 'int', description: 'Windows Security event ID: 4624 (logon success), 4625 (logon failure), 4672 (admin privileges assigned).' },
          { name: 'TargetUserName', type: 'string', description: 'The account being authenticated.' },
          { name: 'LogonType', type: 'int', description: '2 = interactive, 3 = network, 10 = RDP.' },
          { name: 'SourceIP', type: 'string', description: 'Source IP of the logon attempt.' },
        ],
        sample_rows: securityEventsRows,
      },
      steps: [
        {
          title: '1. SELECT / FROM / WHERE',
          explanation: 'Standard SQL structure: SELECT names the columns you want (or * for all), FROM names the table, WHERE filters rows. Strings need quotes; numbers don\'t.',
          syntax: 'SELECT * FROM TableName WHERE Column = value',
          example_query: 'SELECT * FROM SecurityEvents WHERE EventID = 4625',
          example_note: 'Returns every failed-logon row.',
        },
        {
          title: '2. Combine conditions with AND',
          explanation: 'Multiple WHERE conditions combine with AND (or OR) exactly like any SQL dialect.',
          syntax: 'SELECT * FROM TableName WHERE Cond1 AND Cond2',
          example_query: "SELECT * FROM SecurityEvents WHERE EventID = 4625 AND SourceIP = '203.0.113.55'",
          example_note: 'Narrows to failed logons specifically from one source IP.',
        },
        {
          title: '3. GROUP BY and HAVING',
          explanation: 'GROUP BY collapses rows sharing the same value(s) into one row per group. HAVING then filters on the aggregated result — this is the SQL equivalent of KQL/SPL\'s "pipe into another where/stats" pattern, but as its own dedicated keyword.',
          syntax: 'SELECT Column, COUNT(*) AS Alias FROM Table WHERE ... GROUP BY Column HAVING Alias > N',
          example_query: "SELECT TargetUserName, COUNT(*) AS Attempts\nFROM SecurityEvents\nWHERE EventID = 4625\nGROUP BY TargetUserName\nHAVING Attempts > 5",
          example_note: 'One row per targeted account, only kept if it has more than 5 failed attempts.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Write a query against SecurityEvents that returns only failed logon events (EventID = 4625).',
          rows: securityEventsRows,
          hint: 'SELECT * FROM SecurityEvents WHERE EventID = 4625',
          solution: 'SELECT * FROM SecurityEvents WHERE EventID = 4625',
          solutionExplanation: 'A single WHERE condition on EventID is enough to isolate every failed logon in the table.',
          checks: [
            { label: 'Selects from SecurityEvents', test: (q) => q.includes('from securityevents') },
            { label: 'Filters on EventID', test: (q) => q.includes('eventid') },
            { label: 'Targets the failed-logon event ID (4625)', test: (q) => q.includes('4625') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'The service account svc_backup is failing to log on repeatedly from one host. Write a query that groups failed logons (4625) by TargetUserName and keeps only accounts with more than 2 attempts.',
          rows: securityEventsRows,
          hint: 'Use GROUP BY TargetUserName with a COUNT(*) alias, and filter the aggregate with HAVING.',
          solution: 'SELECT TargetUserName, COUNT(*) AS Attempts\nFROM SecurityEvents\nWHERE EventID = 4625\nGROUP BY TargetUserName\nHAVING Attempts > 2',
          solutionExplanation: 'This isolates svc_backup with 3 failed attempts, while single-attempt accounts (r.chen, t.nguyen, etc. — a spray pattern, not a brute force) are filtered out by the HAVING clause.',
          checks: [
            { label: 'Filters on EventID = 4625', test: (q) => q.includes('4625') },
            { label: 'Uses GROUP BY TargetUserName', test: (q) => q.includes('group by') && q.includes('targetusername') },
            { label: 'Uses COUNT(*)', test: (q) => /count\s*\(\s*\*\s*\)/.test(q) },
            { label: 'Uses HAVING with a numeric threshold', test: (q) => q.includes('having') && /[<>]=?\s*\d/.test(q) },
          ],
        },
      ],
    },
    {
      id: 'aggregation-deep-dive',
      title: 'Aggregation Deep Dive — COUNT(DISTINCT ...) and Multi-Column Grouping',
      estimated_minutes: 15,
      table: {
        name: 'SecurityEvents',
        description: 'Same table as the previous lesson — this one focuses entirely on the aggregation half of SQL, since that\'s where most real detections actually live.',
        fields: [
          { name: 'EventID', type: 'int', description: 'Windows Security event ID.' },
          { name: 'TargetUserName', type: 'string', description: 'The account being authenticated.' },
          { name: 'SourceIP', type: 'string', description: 'Source IP of the logon attempt.' },
        ],
        sample_rows: securityEventsRows,
      },
      steps: [
        {
          title: '1. COUNT(*) vs. COUNT(DISTINCT column)',
          explanation: 'COUNT(*) counts every matching row. COUNT(DISTINCT column) counts unique values of that column — the difference between "how many attempts happened" and "how many different accounts were targeted", which is exactly the spray-vs-brute-force distinction.',
          syntax: 'SELECT SourceIP, COUNT(DISTINCT TargetUserName) AS FailedUsers FROM ... GROUP BY SourceIP',
          example_query: "SELECT SourceIP, COUNT(DISTINCT TargetUserName) AS FailedUsers, COUNT(*) AS Attempts\nFROM SecurityEvents\nWHERE EventID = 4625\nGROUP BY SourceIP",
          example_note: 'Shows both metrics side by side per source IP — a spray shows high FailedUsers with low Attempts-per-user; a brute force shows the opposite.',
        },
        {
          title: '2. Grouping by more than one column',
          explanation: 'GROUP BY can take a comma-separated list — the result has one row per unique combination of all listed columns.',
          syntax: 'GROUP BY Column1, Column2',
          example_query: "SELECT TargetUserName, SourceIP, COUNT(*) AS Attempts\nFROM SecurityEvents\nWHERE EventID = 4625\nGROUP BY TargetUserName, SourceIP",
          example_note: 'Useful when you need to know not just who was targeted, but from where — helpful once you\'re past initial triage.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Write a query that groups failed logons (4625) by SourceIP, showing both a distinct count of TargetUserName and a raw COUNT(*), to distinguish spray from brute force.',
          rows: securityEventsRows,
          hint: 'SELECT SourceIP, COUNT(DISTINCT TargetUserName) AS FailedUsers, COUNT(*) AS Attempts ... GROUP BY SourceIP',
          solution: 'SELECT SourceIP, COUNT(DISTINCT TargetUserName) AS FailedUsers, COUNT(*) AS Attempts\nFROM SecurityEvents\nWHERE EventID = 4625\nGROUP BY SourceIP',
          solutionExplanation: '203.0.113.55 shows FailedUsers=5 with Attempts=5 (one attempt per account — a spray); 10.10.10.47 shows FailedUsers=1 with Attempts=3 (all against svc_backup — a brute force). Same query, two different attack shapes visible side by side.',
          checks: [
            { label: 'Filters on EventID = 4625', test: (q) => q.includes('4625') },
            { label: 'Uses COUNT(DISTINCT ...)', test: (q) => /count\s*\(\s*distinct/i.test(q) },
            { label: 'Also uses a raw COUNT(*)', test: (q) => /count\s*\(\s*\*\s*\)/.test(q) },
            { label: 'Groups by SourceIP', test: (q) => q.includes('group by') && q.includes('sourceip') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'Write a query that groups failed logons by both TargetUserName and SourceIP together, with a COUNT(*) attempt total.',
          rows: securityEventsRows,
          hint: 'List both columns in GROUP BY, separated by a comma.',
          solution: 'SELECT TargetUserName, SourceIP, COUNT(*) AS Attempts\nFROM SecurityEvents\nWHERE EventID = 4625\nGROUP BY TargetUserName, SourceIP',
          solutionExplanation: 'Grouping by both columns together gives you the finest-grained view: exactly which account/source pairs had failed attempts, and how many.',
          checks: [
            { label: 'Filters on EventID = 4625', test: (q) => q.includes('4625') },
            { label: 'Groups by TargetUserName and SourceIP', test: (q) => q.includes('group by') && q.includes('targetusername') && q.includes('sourceip') },
            { label: 'Uses COUNT(*)', test: (q) => /count\s*\(\s*\*\s*\)/.test(q) },
          ],
        },
      ],
    },
    {
      id: 'email-events-campaign',
      title: 'EmailEvents — Campaign Correlation',
      estimated_minutes: 15,
      table: {
        name: 'EmailEvents',
        description: 'SEM\'s representation of mail-gateway event data — the same table used in this app\'s Phishing Attachment scenario lab.',
        fields: [
          { name: 'TimeGenerated', type: 'datetime', description: 'When the message was processed.' },
          { name: 'Sender', type: 'string', description: 'The sending address.' },
          { name: 'Recipient', type: 'string', description: 'The receiving mailbox.' },
          { name: 'Subject', type: 'string', description: 'Message subject line — varies across a campaign.' },
          { name: 'AttachmentHash', type: 'string', description: 'SHA256 of any attachment — stable across every copy of the same payload.' },
        ],
        sample_rows: emailEventsRows,
      },
      steps: [
        {
          title: '1. Filter on the hash, not the subject',
          explanation: 'Same principle as the KQL and SPL tracks: subject lines are cheap for an attacker to vary, the attachment hash is not.',
          syntax: "SELECT * FROM EmailEvents WHERE AttachmentHash = '<hash>'",
          example_query: "SELECT * FROM EmailEvents WHERE AttachmentHash = '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456'",
          example_note: 'Every recipient of the identical attachment, regardless of subject line variation.',
        },
        {
          title: '2. Size the campaign with COUNT(DISTINCT Recipient)',
          explanation: 'Group by sender, count distinct recipients — a real vendor doesn\'t send the same invoice to five different people in two minutes.',
          syntax: "SELECT Sender, COUNT(DISTINCT Recipient) AS Recipients FROM EmailEvents WHERE AttachmentHash = '<hash>' GROUP BY Sender",
          example_query: "SELECT Sender, COUNT(DISTINCT Recipient) AS Recipients\nFROM EmailEvents\nWHERE AttachmentHash = '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456'\nGROUP BY Sender",
          example_note: 'One row per sender, with the distinct-recipient fan-out for that exact payload.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Write a query returning every message carrying the attachment hash 9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456.',
          rows: emailEventsRows,
          hint: "SELECT * FROM EmailEvents WHERE AttachmentHash = '<the hash>'",
          solution: "SELECT * FROM EmailEvents\nWHERE AttachmentHash = '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456'",
          solutionExplanation: 'This returns the 6 campaign rows while correctly excluding the unrelated clean vendor email, even though it shares a recipient.',
          checks: [
            { label: 'Selects from EmailEvents', test: (q) => q.includes('from emailevents') },
            { label: 'Filters on the exact attachment hash', test: (q) => q.includes('9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'Scope the campaign: filter to the malicious hash, then group by Sender with a COUNT(DISTINCT Recipient) alias.',
          rows: emailEventsRows,
          hint: 'GROUP BY Sender, and use COUNT(DISTINCT Recipient) AS Recipients in the SELECT list.',
          solution: "SELECT Sender, COUNT(DISTINCT Recipient) AS Recipients\nFROM EmailEvents\nWHERE AttachmentHash = '9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456'\nGROUP BY Sender",
          solutionExplanation: 'Produces one row: billing@global-freight-track.com with Recipients=6 — the campaign\'s full scope in a single line.',
          checks: [
            { label: 'Filters on the attachment hash', test: (q) => q.includes('9f2c1a7bde34567890abcdef1234567890abcdef1234567890abcdef123456') },
            { label: 'Uses COUNT(DISTINCT Recipient)', test: (q) => /count\s*\(\s*distinct\s+recipient\s*\)/i.test(q) },
            { label: 'Groups by Sender', test: (q) => q.includes('group by') && q.includes('sender') },
          ],
        },
      ],
    },
  ],
};
