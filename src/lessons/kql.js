// KQL (Kusto Query Language) track — tables, field names, and event
// semantics here are modeled directly on real Microsoft Sentinel / Microsoft
// Defender Advanced Hunting tables: SecurityEvent, SigninLogs, and
// DeviceProcessEvents are genuine table names in those products, and the
// fields listed are their real columns (trimmed to what's relevant here).

const securityEventRows = [
  { TimeGenerated: '2026-07-20T08:01:12Z', Computer: 'DC01.corp.local', EventID: 4624, Account: 'CORP\\a.silva', LogonType: 3, IpAddress: '10.10.10.41', TargetUserName: 'a.silva', WorkstationName: 'WS-12' },
  { TimeGenerated: '2026-07-20T08:03:45Z', Computer: 'DC01.corp.local', EventID: 4625, Account: 'CORP\\r.chen', LogonType: 3, IpAddress: '203.0.113.55', TargetUserName: 'r.chen', WorkstationName: 'UNKNOWN' },
  { TimeGenerated: '2026-07-20T08:03:58Z', Computer: 'DC01.corp.local', EventID: 4625, Account: 'CORP\\t.nguyen', LogonType: 3, IpAddress: '203.0.113.55', TargetUserName: 't.nguyen', WorkstationName: 'UNKNOWN' },
  { TimeGenerated: '2026-07-20T08:04:10Z', Computer: 'DC01.corp.local', EventID: 4625, Account: 'CORP\\j.park', LogonType: 3, IpAddress: '203.0.113.55', TargetUserName: 'j.park', WorkstationName: 'UNKNOWN' },
  { TimeGenerated: '2026-07-20T08:04:31Z', Computer: 'DC01.corp.local', EventID: 4625, Account: 'CORP\\m.reyes', LogonType: 3, IpAddress: '203.0.113.55', TargetUserName: 'm.reyes', WorkstationName: 'UNKNOWN' },
  { TimeGenerated: '2026-07-20T08:04:52Z', Computer: 'DC01.corp.local', EventID: 4625, Account: 'CORP\\d.foster', LogonType: 3, IpAddress: '203.0.113.55', TargetUserName: 'd.foster', WorkstationName: 'UNKNOWN' },
  { TimeGenerated: '2026-07-20T08:10:02Z', Computer: 'WS-12.corp.local', EventID: 4672, Account: 'CORP\\a.silva', LogonType: 3, IpAddress: '10.10.10.41', TargetUserName: 'a.silva', WorkstationName: 'WS-12' },
  { TimeGenerated: '2026-07-20T09:15:20Z', Computer: 'DC01.corp.local', EventID: 4625, Account: 'CORP\\svc_backup', LogonType: 3, IpAddress: '10.10.10.47', TargetUserName: 'svc_backup', WorkstationName: 'WS-07' },
];

const signinLogsRows = [
  { TimeGenerated: '2026-07-21T06:58:03Z', UserPrincipalName: 'r.chen@corp.onmicrosoft.com', AppDisplayName: 'Office 365 Exchange Online', IPAddress: '198.51.100.24', ResultType: 50126, ResultDescription: 'Invalid username or password', City: 'Unknown', CountryOrRegion: 'RO', ConditionalAccessStatus: 'notApplied' },
  { TimeGenerated: '2026-07-21T06:59:11Z', UserPrincipalName: 't.nguyen@corp.onmicrosoft.com', AppDisplayName: 'Office 365 Exchange Online', IPAddress: '198.51.100.24', ResultType: 50126, ResultDescription: 'Invalid username or password', City: 'Unknown', CountryOrRegion: 'RO', ConditionalAccessStatus: 'notApplied' },
  { TimeGenerated: '2026-07-21T07:00:47Z', UserPrincipalName: 'j.park@corp.onmicrosoft.com', AppDisplayName: 'Office 365 Exchange Online', IPAddress: '198.51.100.24', ResultType: 50126, ResultDescription: 'Invalid username or password', City: 'Unknown', CountryOrRegion: 'RO', ConditionalAccessStatus: 'notApplied' },
  { TimeGenerated: '2026-07-21T07:02:30Z', UserPrincipalName: 'm.reyes@corp.onmicrosoft.com', AppDisplayName: 'Office 365 Exchange Online', IPAddress: '198.51.100.24', ResultType: 50126, ResultDescription: 'Invalid username or password', City: 'Unknown', CountryOrRegion: 'RO', ConditionalAccessStatus: 'notApplied' },
  { TimeGenerated: '2026-07-21T07:04:02Z', UserPrincipalName: 'd.foster@corp.onmicrosoft.com', AppDisplayName: 'Office 365 Exchange Online', IPAddress: '198.51.100.24', ResultType: 50126, ResultDescription: 'Invalid username or password', City: 'Unknown', CountryOrRegion: 'RO', ConditionalAccessStatus: 'notApplied' },
  { TimeGenerated: '2026-07-21T07:05:40Z', UserPrincipalName: 'a.silva@corp.onmicrosoft.com', AppDisplayName: 'Office 365 Exchange Online', IPAddress: '10.10.10.41', ResultType: 0, ResultDescription: 'Success', City: 'Austin', CountryOrRegion: 'US', ConditionalAccessStatus: 'success' },
  { TimeGenerated: '2026-07-21T07:10:15Z', UserPrincipalName: 'r.chen@corp.onmicrosoft.com', AppDisplayName: 'Office 365 Exchange Online', IPAddress: '10.10.10.55', ResultType: 0, ResultDescription: 'Success', City: 'Austin', CountryOrRegion: 'US', ConditionalAccessStatus: 'success' },
];

const deviceProcessRows = [
  { Timestamp: '2026-07-22T13:02:11Z', DeviceName: 'ws-22.corp.local', FileName: 'winword.exe', ProcessCommandLine: '"C:\\Program Files\\Microsoft Office\\WINWORD.EXE" /n "Invoice_4471.doc"', AccountName: 'd.foster', InitiatingProcessFileName: 'explorer.exe', InitiatingProcessCommandLine: 'explorer.exe', SHA256: 'a1b2c3d4e5f6...' },
  { Timestamp: '2026-07-22T13:02:44Z', DeviceName: 'ws-22.corp.local', FileName: 'powershell.exe', ProcessCommandLine: 'powershell.exe -nop -w hidden -enc SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQA...', AccountName: 'd.foster', InitiatingProcessFileName: 'winword.exe', InitiatingProcessCommandLine: '"C:\\Program Files\\Microsoft Office\\WINWORD.EXE" /n "Invoice_4471.doc"', SHA256: '221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f' },
  { Timestamp: '2026-07-22T09:11:02Z', DeviceName: 'ws-15.corp.local', FileName: 'cmd.exe', ProcessCommandLine: 'cmd.exe /c whoami /all', AccountName: 'a.silva', InitiatingProcessFileName: 'explorer.exe', InitiatingProcessCommandLine: 'explorer.exe', SHA256: 'b3c4d5e6f7a8...' },
  { Timestamp: '2026-07-22T09:12:19Z', DeviceName: 'ws-15.corp.local', FileName: 'powershell.exe', ProcessCommandLine: 'powershell.exe Get-Process', AccountName: 'a.silva', InitiatingProcessFileName: 'explorer.exe', InitiatingProcessCommandLine: 'explorer.exe', SHA256: 'c4d5e6f7a8b9...' },
  { Timestamp: '2026-07-22T14:47:33Z', DeviceName: 'ws-04.corp.local', FileName: 'outlook.exe', ProcessCommandLine: 'outlook.exe /recycle', AccountName: 'j.park', InitiatingProcessFileName: 'explorer.exe', InitiatingProcessCommandLine: 'explorer.exe', SHA256: 'd5e6f7a8b9c0...' },
];

export default {
  id: 'kql',
  name: 'KQL',
  platform: 'Microsoft Sentinel / Microsoft Defender (Advanced Hunting)',
  description: 'The query language behind Microsoft Sentinel and Defender XDR — pipe-based, table-first, built for hunting across cloud-scale telemetry.',
  lessons: [
    {
      id: 'security-event-basics',
      title: 'SecurityEvent — Filtering Windows Logon Events',
      estimated_minutes: 15,
      table: {
        name: 'SecurityEvent',
        description: 'A real Microsoft Sentinel / Log Analytics table populated by the Azure Monitor Agent forwarding Windows Security event log data from domain-joined machines. This is the same table the Password Spray and AD Brute Force scenario labs are built on.',
        fields: [
          { name: 'TimeGenerated', type: 'datetime', description: 'When Log Analytics ingested the event.' },
          { name: 'Computer', type: 'string', description: 'The machine that generated the event (usually a DC for logon events).' },
          { name: 'EventID', type: 'int', description: 'The Windows Security event ID — 4624 (logon success), 4625 (logon failure), 4672 (special/admin privileges assigned), 4740 (account locked out).' },
          { name: 'Account', type: 'string', description: 'The account in DOMAIN\\user format.' },
          { name: 'TargetUserName', type: 'string', description: 'The username being authenticated, without the domain prefix.' },
          { name: 'LogonType', type: 'int', description: '2 = interactive, 3 = network, 10 = RemoteInteractive (RDP).' },
          { name: 'IpAddress', type: 'string', description: 'Source IP address of the logon attempt.' },
          { name: 'WorkstationName', type: 'string', description: 'Name of the workstation the logon was attempted from, if known.' },
        ],
        sample_rows: securityEventRows,
      },
      steps: [
        {
          title: '1. A table name alone is a query',
          explanation: 'In KQL, just typing a table name returns every row in it (within the query\'s time range) — there\'s no SELECT keyword. Everything after that starts with a pipe ( | ) that feeds the previous result into the next operator, left to right.',
          syntax: 'TableName',
          example_query: 'SecurityEvent',
          example_note: 'Returns every row currently loaded from the SecurityEvent table — useful for a first look at what columns and values actually exist before you start filtering.',
        },
        {
          title: '2. Filter rows with where',
          explanation: 'The where operator keeps only rows matching a condition. Numbers (like EventID) don\'t need quotes; strings do. Use == for exact match.',
          syntax: 'TableName | where Column == value',
          example_query: 'SecurityEvent\n| where EventID == 4624',
          example_note: 'Keeps only successful logon events (4624). Swap to 4625 for failures, or 4740 for lockouts.',
        },
        {
          title: '3. Narrow the time window',
          explanation: 'Real Sentinel data spans days or months. ago() expresses a relative time offset from now — ago(1h) means "in the last hour". This keeps queries fast and results relevant.',
          syntax: 'TableName | where TimeGenerated > ago(1h)',
          example_query: 'SecurityEvent\n| where EventID == 4625\n| where TimeGenerated > ago(2h)',
          example_note: 'Chaining a second where is normal KQL style — each pipe stage narrows the result further, like a funnel.',
        },
        {
          title: '4. Choose your columns with project',
          explanation: 'project trims the result down to only the columns you care about, in the order you list them — useful once you\'ve confirmed a filter works and want a clean, readable result set.',
          syntax: 'TableName | where ... | project Col1, Col2, Col3',
          example_query: 'SecurityEvent\n| where EventID == 4625\n| project TimeGenerated, TargetUserName, IpAddress',
          example_note: 'Same filtered rows as before, but only the three columns that actually matter for this investigation are shown.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Write a KQL query against SecurityEvent that returns only failed logon events (EventID 4625).',
          rows: securityEventRows,
          hint: 'Start with the table name, pipe into where, and compare EventID to the failed-logon event ID with ==.',
          solution: 'SecurityEvent\n| where EventID == 4625',
          solutionExplanation: 'This filters the table down to just the rows representing failed logon attempts — the same first move you\'d make investigating any brute-force or spray alert.',
          checks: [
            { label: 'References the SecurityEvent table', test: (q) => q.includes('securityevent') },
            { label: 'Filters on EventID', test: (q) => q.includes('eventid') },
            { label: 'Targets the failed-logon event ID (4625)', test: (q) => q.includes('4625') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'One IP address (203.0.113.55) is hitting many different accounts. Write a query that filters to failed logons (4625) and counts attempts, grouped by TargetUserName, so you can see the fan-out.',
          rows: securityEventRows,
          hint: 'Use summarize count() by TargetUserName after your where clause — that\'s KQL\'s aggregation stage.',
          solution: 'SecurityEvent\n| where EventID == 4625\n| where IpAddress == "203.0.113.55"\n| summarize Attempts = count() by TargetUserName',
          solutionExplanation: 'summarize count() by TargetUserName turns a flat list of failed logons into one row per targeted account with an attempt count — exactly the shape you need to recognize a spray pattern (many accounts, one source, low attempts each).',
          checks: [
            { label: 'Filters on EventID 4625', test: (q) => q.includes('4625') },
            { label: 'References the source IP', test: (q) => q.includes('203.0.113.55') },
            { label: 'Uses summarize with count()', test: (q) => q.includes('summarize') && q.includes('count(') },
            { label: 'Groups by TargetUserName', test: (q) => /\bby\b/.test(q) && q.includes('targetusername') },
          ],
        },
      ],
    },
    {
      id: 'signin-logs-basics',
      title: 'SigninLogs — Azure AD / Entra ID Sign-in Analysis',
      estimated_minutes: 20,
      table: {
        name: 'SigninLogs',
        description: 'A real Microsoft Sentinel table populated by Entra ID (Azure AD) sign-in diagnostic logs — the cloud-side equivalent of SecurityEvent\'s on-prem Windows logons. Note: real SigninLogs nests location data under a dynamic column (LocationDetails); it\'s flattened to City/CountryOrRegion here for readability.',
        fields: [
          { name: 'TimeGenerated', type: 'datetime', description: 'When the sign-in event was logged.' },
          { name: 'UserPrincipalName', type: 'string', description: 'The user\'s full UPN, e.g. r.chen@corp.onmicrosoft.com.' },
          { name: 'AppDisplayName', type: 'string', description: 'The application the user signed into (e.g. Office 365 Exchange Online).' },
          { name: 'IPAddress', type: 'string', description: 'Source IP of the sign-in attempt.' },
          { name: 'ResultType', type: 'int', description: 'Real Entra ID sign-in result code. 0 = success. Non-zero = a specific failure reason — 50126 is "invalid username or password", 50053 is "account locked".' },
          { name: 'ResultDescription', type: 'string', description: 'Human-readable text for the ResultType code.' },
          { name: 'City', type: 'string', description: 'Approximate geolocation of the source IP.' },
          { name: 'CountryOrRegion', type: 'string', description: 'ISO country/region code for the source IP.' },
          { name: 'ConditionalAccessStatus', type: 'string', description: 'success, failure, or notApplied — whether a Conditional Access policy evaluated this sign-in.' },
        ],
        sample_rows: signinLogsRows,
      },
      steps: [
        {
          title: '1. ResultType is a code, not a boolean',
          explanation: 'Unlike SecurityEvent\'s separate 4624/4625 event IDs, SigninLogs uses one event shape for every sign-in and encodes the outcome in ResultType. 0 always means success; any other value is a real Entra ID error code worth looking up.',
          syntax: 'SigninLogs | where ResultType != 0',
          example_query: 'SigninLogs\n| where ResultType != 0',
          example_note: 'Returns every failed sign-in, regardless of which specific error caused it.',
        },
        {
          title: '2. Aggregate with summarize + dcount()',
          explanation: 'dcount() counts distinct values rather than rows — the same distinction that separates a password spray (many distinct accounts) from a targeted brute force (one account, many attempts) in the scenario labs.',
          syntax: 'SigninLogs | where ... | summarize Alias = dcount(Column) by GroupColumn',
          example_query: 'SigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress',
          example_note: 'One row per source IP, with a count of how many distinct accounts it tried and failed against.',
        },
        {
          title: '3. Chain another where after summarize',
          explanation: 'KQL doesn\'t have a separate HAVING keyword like SQL — you just pipe the aggregated result into another where. This is a common point of confusion for people coming from SQL, and worth remembering.',
          syntax: 'SigninLogs | ... | summarize ... by ... | where AggregatedColumn > N',
          example_query: 'SigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > 4',
          example_note: 'Now only IPs that failed sign-in against more than 4 distinct accounts remain — a spray-shaped result.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Write a query returning every failed sign-in (ResultType != 0) for the user r.chen@corp.onmicrosoft.com.',
          rows: signinLogsRows,
          hint: 'Filter on both ResultType != 0 and UserPrincipalName == "r.chen@corp.onmicrosoft.com".',
          solution: 'SigninLogs\n| where ResultType != 0\n| where UserPrincipalName == "r.chen@corp.onmicrosoft.com"',
          solutionExplanation: 'Two where clauses chained together both need to hold true (KQL ANDs consecutive where stages), narrowing to just this user\'s failures.',
          checks: [
            { label: 'References the SigninLogs table', test: (q) => q.includes('signinlogs') },
            { label: 'Filters on ResultType (non-success)', test: (q) => q.includes('resulttype') },
            { label: 'Targets r.chen\'s UPN', test: (q) => q.includes('r.chen') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'Detect a password-spray pattern in SigninLogs: group failed sign-ins by IPAddress, count distinct UserPrincipalName values touched, and keep only IPs above 4 distinct accounts.',
          rows: signinLogsRows,
          hint: 'This is the same shape as the walkthrough in step 2/3 above — dcount() by IPAddress, then a follow-up where on the aggregated count.',
          solution: 'SigninLogs\n| where ResultType != 0\n| summarize FailedUsers = dcount(UserPrincipalName) by IPAddress\n| where FailedUsers > 4',
          solutionExplanation: 'This is functionally the cloud-identity equivalent of the on-prem password-spray detection query from the SecurityEvent lesson and the Password Spray scenario lab — same logic, different table.',
          checks: [
            { label: 'Filters on failed sign-ins (ResultType)', test: (q) => q.includes('resulttype') },
            { label: 'Uses dcount()', test: (q) => /dcount\s*\(/.test(q) },
            { label: 'Groups by IPAddress', test: (q) => /\bby\b/.test(q) && q.includes('ipaddress') },
            { label: 'Applies a numeric threshold on the aggregated count', test: (q) => /[<>]=?\s*\d/.test(q) },
          ],
        },
      ],
    },
    {
      id: 'device-process-events',
      title: 'DeviceProcessEvents — Endpoint Telemetry (Defender for Endpoint)',
      estimated_minutes: 20,
      table: {
        name: 'DeviceProcessEvents',
        description: 'A real Microsoft Defender for Endpoint (MDE) Advanced Hunting table recording every process that starts on an onboarded device — the same schema security teams use to hunt for malware execution, living-off-the-land binaries, and macro-dropped payloads like the one in the Phishing Attachment scenario lab.',
        fields: [
          { name: 'Timestamp', type: 'datetime', description: 'When the process started.' },
          { name: 'DeviceName', type: 'string', description: 'The onboarded device the process ran on.' },
          { name: 'FileName', type: 'string', description: 'The executable that ran, e.g. powershell.exe.' },
          { name: 'ProcessCommandLine', type: 'string', description: 'The full command line, including arguments.' },
          { name: 'AccountName', type: 'string', description: 'The user context the process ran under.' },
          { name: 'InitiatingProcessFileName', type: 'string', description: 'The parent process that launched this one.' },
          { name: 'InitiatingProcessCommandLine', type: 'string', description: 'The parent process\'s full command line.' },
          { name: 'SHA256', type: 'string', description: 'Hash of the executed file — useful for threat-intel pivoting.' },
        ],
        sample_rows: deviceProcessRows,
      },
      steps: [
        {
          title: '1. has vs. contains vs. ==',
          explanation: '== is exact match. contains is a plain substring search. has looks for a whole "word" (tokenized on non-alphanumeric boundaries) and is both faster and less prone to accidental partial-word matches in real Sentinel/Defender — prefer has for command-line keyword hunting unless you specifically need substring matching.',
          syntax: 'TableName | where Column has "token"',
          example_query: 'DeviceProcessEvents\n| where FileName == "powershell.exe"\n| where ProcessCommandLine has "-enc"',
          example_note: 'Finds PowerShell invocations whose command line contains the encoded-command flag as a distinct token.',
        },
        {
          title: '2. Pivot on the parent process',
          explanation: 'InitiatingProcessFileName tells you what launched the process you\'re looking at. A shell or scripting engine spawned by an Office application (Word, Excel, Outlook) rather than by a user double-clicking it is one of the most reliable macro-malware signals there is.',
          syntax: 'TableName | where InitiatingProcessFileName == "winword.exe"',
          example_query: 'DeviceProcessEvents\n| where InitiatingProcessFileName == "winword.exe"\n| project Timestamp, DeviceName, FileName, ProcessCommandLine',
          example_note: 'Surfaces anything Word spawned — legitimate use is rare, since Word doesn\'t normally launch child processes on its own.',
        },
      ],
      exercises: [
        {
          id: 'ex1',
          prompt: 'Find every process where FileName is powershell.exe and the command line contains an encoded-command flag (-enc).',
          rows: deviceProcessRows,
          hint: 'Two where clauses: one on FileName, one on ProcessCommandLine using has or contains with "-enc".',
          solution: 'DeviceProcessEvents\n| where FileName == "powershell.exe"\n| where ProcessCommandLine has "-enc"',
          solutionExplanation: 'This is the exact detection logic behind the Detection Builder\'s PowerShell Encoded Command exercise, expressed against DeviceProcessEvents\'s real MDE schema instead of a Windows Security event.',
          checks: [
            { label: 'References the DeviceProcessEvents table', test: (q) => q.includes('deviceprocessevents') },
            { label: 'Filters on FileName == powershell.exe', test: (q) => q.includes('filename') && q.includes('powershell') },
            { label: 'Checks ProcessCommandLine for the encoded flag', test: (q) => q.includes('processcommandline') && q.includes('-enc') },
          ],
        },
        {
          id: 'ex2',
          prompt: 'Find any process launched with winword.exe as the parent (InitiatingProcessFileName), and project Timestamp, DeviceName, FileName, and ProcessCommandLine.',
          rows: deviceProcessRows,
          hint: 'Filter on InitiatingProcessFileName, then use project to trim the columns.',
          solution: 'DeviceProcessEvents\n| where InitiatingProcessFileName == "winword.exe"\n| project Timestamp, DeviceName, FileName, ProcessCommandLine',
          solutionExplanation: 'This surfaces the PowerShell process spawned by Word in the sample data — the same macro-drops-a-loader chain investigated in the Phishing Attachment scenario lab, viewed from the endpoint side instead of the mail gateway side.',
          checks: [
            { label: 'Filters on InitiatingProcessFileName == winword.exe', test: (q) => q.includes('initiatingprocessfilename') && q.includes('winword') },
            { label: 'Uses project to select columns', test: (q) => q.includes('project') },
          ],
        },
      ],
    },
  ],
};
