import { tableRef } from '../tableRef.js';

export default {
  id: 'capstone-lateral-movement',
  title: '18. Capstone: Endpoint & Lateral Movement Investigation',
  estimated_minutes: 30,
  tables: [tableRef('IdentityQueryEvents'), tableRef('DeviceProcessEvents'), tableRef('IdentityLogonEvents'), tableRef('DeviceLogonEvents'), tableRef('AuditLogs')],
  steps: [
    {
      title: 'One incident, five tables, one story',
      explanation:
        'A real lateral-movement investigation almost never lives in a single table — it\'s reconstructed by checking each relevant table for its own piece of the story, then assembling a timeline across all of them. This capstone walks through exactly that: reconnaissance (IdentityQueryEvents), credential theft (DeviceProcessEvents), lateral logons (IdentityLogonEvents, DeviceLogonEvents), and privilege escalation (AuditLogs) — five separate, single-table queries that together tell one coherent attack chain.',
      syntax: '-- check each table for its own piece of evidence --',
      example_query: 'IdentityQueryEvents\n| where Query has "Domain Admins"',
      example_note: 'Stage 1, reconnaissance: who has been enumerating the Domain Admins group? This is usually the earliest signal in the whole chain.',
    },
    {
      title: 'Credential theft leaves a process on disk',
      explanation:
        'Dumping credentials from LSASS memory (procdump, comsvcs.dll MiniDump, Mimikatz, and similar tools) is one of the most reliable, well-known techniques for turning "I have a foothold on one machine" into "I have credentials I can use elsewhere." DeviceProcessEvents is where that action shows up.',
      syntax: 'DeviceProcessEvents | where FileName == "..." or ProcessCommandLine has "lsass"',
      example_query: 'DeviceProcessEvents\n| where FileName == "procdump64.exe"',
      example_note: 'Stage 2: the specific process, on the specific host, run by the specific account — this is the moment the attacker got what they needed to move laterally.',
    },
    {
      title: 'Lateral movement shows up as an authentication anomaly',
      explanation:
        'Once an attacker has credentials, using them to log into OTHER machines is lateral movement — and it tends to look wrong in a specific way: NTLM authentication in an environment that\'s normally Kerberos-first, combined with local admin rights on machines the account doesn\'t normally touch.',
      syntax: 'IdentityLogonEvents | where Protocol == "NTLM" and IsLocalAdmin == true',
      example_query: 'IdentityLogonEvents\n| where Protocol == "NTLM" and IsLocalAdmin == true',
      example_note: 'Stage 3: every NTLM logon where the account also has local admin — a much smaller, much more suspicious set than "every logon."',
    },
    {
      title: 'The finish line: privilege escalation in the identity plane',
      explanation:
        'The final, most damaging step is usually turning endpoint access into directory-level control — adding the compromised account to a high-privilege role. This is exactly why AuditLogs matters even in an investigation that started on an endpoint: the attack doesn\'t end where the malware runs, it ends where the privileges land.',
      syntax: 'AuditLogs | where OperationName == "Add member to role" and TargetResourceName == "..."',
      example_query: 'AuditLogs\n| where OperationName == "Add member to role" and TargetResourceName == "Global Administrator"',
      example_note: 'Stage 4: the moment the compromised account became a Global Administrator — the point an incident goes from "contain this endpoint" to "assume the whole tenant is at risk."',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'In IdentityQueryEvents, find any query whose Query text mentions "Domain Admins" — the reconnaissance step.',
      hint: 'where Query has "Domain Admins".',
      solution: 'IdentityQueryEvents\n| where Query has "Domain Admins"',
      solutionExplanation: 'This surfaces the SAMR/LDAP enumeration of the Domain Admins group — the earliest visible step in the whole chain.',
      checks: [
        { label: 'References IdentityQueryEvents', test: (q) => q.includes('identityqueryevents') },
        { label: 'Filters Query for "Domain Admins"', test: (q) => q.includes('query') && q.includes('domain admins') },
      ],
    },
    {
      id: 'ex2',
      prompt: 'In DeviceProcessEvents, find the process named "procdump64.exe" — the credential-dumping tool.',
      hint: 'where FileName == "procdump64.exe".',
      solution: 'DeviceProcessEvents\n| where FileName == "procdump64.exe"',
      solutionExplanation: 'This is the exact moment credentials were dumped from LSASS memory — the pivot point between "one compromised endpoint" and "an attacker with reusable credentials."',
      checks: [
        { label: 'References DeviceProcessEvents', test: (q) => q.includes('deviceprocessevents') },
        { label: 'Filters FileName == procdump64.exe', test: (q) => q.includes('filename') && q.includes('procdump64.exe') },
      ],
    },
    {
      id: 'ex3',
      prompt: 'In IdentityLogonEvents, find every logon using NTLM where the account also has local admin rights (IsLocalAdmin == true).',
      hint: 'where Protocol == "NTLM" and IsLocalAdmin == true.',
      solution: 'IdentityLogonEvents\n| where Protocol == "NTLM" and IsLocalAdmin == true',
      solutionExplanation: 'The combination — NTLM instead of the environment\'s normal Kerberos, AND admin rights — is what makes this a meaningfully narrow, high-confidence result instead of generic noise.',
      checks: [
        { label: 'References IdentityLogonEvents', test: (q) => q.includes('identitylogonevents') },
        { label: 'Filters Protocol == NTLM', test: (q) => q.includes('protocol') && q.includes('ntlm') },
        { label: 'Filters IsLocalAdmin == true', test: (q) => q.includes('islocaladmin') && q.includes('true') },
      ],
    },
    {
      id: 'ex4',
      prompt:
        'In DeviceLogonEvents, find accounts with network logons (LogonType == "Network") to more than 1 distinct device — the lateral fan-out pattern.',
      hint: 'Filter to Network logons, then dcount(DeviceName) by AccountName, then threshold.',
      solution: 'DeviceLogonEvents\n| where LogonType == "Network"\n| summarize DistinctHosts = dcount(DeviceName) by AccountName\n| where DistinctHosts > 1',
      solutionExplanation: 'One account hopping across multiple hosts via network logons in a short window is the endpoint-side signature of lateral movement — the same dcount-by-entity shape from the identity capstone, applied to hosts instead of accounts.',
      checks: [
        { label: 'Filters LogonType == Network', test: (q) => q.includes('logontype') && q.includes('network') },
        { label: 'Uses dcount(DeviceName) by AccountName', test: (q) => /dcount\s*\(\s*devicename/.test(q) && q.includes('accountname') },
        { label: 'Applies a numeric threshold', test: (q) => /[<>]=?\s*\d/.test(q) },
      ],
    },
    {
      id: 'ex5',
      prompt: 'In AuditLogs, find the "Add member to role" operation that targeted the "Global Administrator" role — the escalation finish line.',
      hint: 'Two conditions: OperationName and TargetResourceName.',
      solution: 'AuditLogs\n| where OperationName == "Add member to role" and TargetResourceName == "Global Administrator"',
      solutionExplanation: 'This closes out the whole chain: reconnaissance, credential theft, lateral movement, and now confirmed privilege escalation — the point where the incident scope becomes "the whole tenant," not just one endpoint.',
      checks: [
        { label: 'References AuditLogs', test: (q) => q.includes('auditlogs') },
        { label: 'Filters OperationName == Add member to role', test: (q) => q.includes('operationname') && q.includes('add member to role') },
        { label: 'Filters TargetResourceName == Global Administrator', test: (q) => q.includes('targetresourcename') && q.includes('global administrator') },
      ],
    },
  ],
};
