import { tableRef } from '../tableRef.js';

export default {
  id: 'capstone-phishing-chain',
  title: '19. Capstone: Phishing-to-Endpoint Chain',
  estimated_minutes: 30,
  tables: [tableRef('EmailEvents'), tableRef('EmailAttachmentInfo'), tableRef('DeviceRegistryEvents'), tableRef('DeviceNetworkEvents'), tableRef('DeviceProcessEvents')],
  steps: [
    {
      title: 'Following one incident across the whole kill chain',
      explanation:
        'A phishing incident starts in the mail system and, if it succeeds, ends up owning an endpoint. This capstone follows a single real chain across five tables: the email itself (EmailEvents), its attachment (EmailAttachmentInfo), the persistence it installed (DeviceRegistryEvents), the command-and-control beacon it phoned home to (DeviceNetworkEvents), and — the key move — using join to pivot the attachment\'s hash directly into DeviceProcessEvents to answer the question that actually matters: did this malicious file ever RUN.',
      syntax: '-- start where the attacker started: the inbox --',
      example_query: 'EmailEvents\n| where SenderFromAddress == "billing@invoice-alerts-secure.net"',
      example_note: 'Stage 1: the phishing email itself, identified by its (spoofed) sender address.',
    },
    {
      title: 'A hash is the thread that ties email to endpoint together',
      explanation:
        'The single most useful pivot in this whole chain is the attachment\'s SHA256 hash — it\'s the same value whether you\'re looking at the email\'s metadata or the process that ran when someone opened it. Once you have the hash from EmailAttachmentInfo, join lets you ask DeviceProcessEvents directly: "did any device, anywhere, ever execute a file with this exact hash?"',
      syntax: 'EmailAttachmentInfo | join kind=inner (DeviceProcessEvents) on SHA256',
      example_query: 'EmailAttachmentInfo\n| where SHA256 == "221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f"\n| join kind=inner (DeviceProcessEvents) on SHA256',
      example_note: 'The result merges the email attachment\'s record with the exact process-execution row on the endpoint that ran it — the moment "someone was emailed something bad" became "that bad thing actually executed."',
    },
    {
      title: 'From execution to persistence to C2 — the rest of the chain',
      explanation:
        'Once you\'ve confirmed execution, the remaining questions are: did it try to survive a reboot (registry persistence), and did it talk to anything outside the network (C2 beacon)? Each is its own single-table query, informed by the device name you just learned from the hash pivot.',
      syntax: 'DeviceRegistryEvents | where DeviceName == "..." and RegistryKey has "Run"\nDeviceNetworkEvents | where DeviceName == "..."',
      example_query: 'DeviceRegistryEvents\n| where DeviceName == "ws-06.corp.local"\n| where RegistryKey has "CurrentVersion\\\\Run"',
      example_note: 'A Run-key registry write on the exact device the malware executed on — the persistence mechanism, confirmed.',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      prompt: 'In EmailEvents, find the email sent from "billing@invoice-alerts-secure.net".',
      hint: 'where SenderFromAddress == "..."',
      solution: 'EmailEvents\n| where SenderFromAddress == "billing@invoice-alerts-secure.net"',
      solutionExplanation: 'The starting point of the whole chain — an email from a spoofed billing address, with an invoice-themed subject.',
      checks: [
        { label: 'References EmailEvents', test: (q) => q.includes('emailevents') },
        { label: 'Filters SenderFromAddress', test: (q) => q.includes('senderfromaddress') && q.includes('invoice-alerts-secure.net') },
      ],
    },
    {
      id: 'ex2',
      prompt:
        'In EmailAttachmentInfo, find the attachment with SHA256 hash 221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f, then join it (kind=inner) to DeviceProcessEvents on SHA256 to see if it ever ran.',
      hint: 'Filter first, then join on the shared SHA256 column.',
      solution: 'EmailAttachmentInfo\n| where SHA256 == "221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f"\n| join kind=inner (DeviceProcessEvents) on SHA256',
      solutionExplanation:
        'This is the single most important pivot in the whole investigation — the join proves the email attachment and an actual endpoint execution are the exact same file, not just a coincidence of similar names.',
      checks: [
        { label: 'References EmailAttachmentInfo', test: (q) => q.includes('emailattachmentinfo') },
        { label: 'Filters on the specific SHA256 hash', test: (q) => q.includes('221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f') },
        { label: 'Uses join kind=inner on DeviceProcessEvents via SHA256', test: (q) => /join\s+kind\s*=\s*inner/.test(q) && q.includes('deviceprocessevents') && q.includes('sha256') },
      ],
    },
    {
      id: 'ex3',
      prompt: 'In DeviceRegistryEvents, find the Run-key persistence written on ws-06.corp.local.',
      hint: 'where DeviceName == "ws-06.corp.local" and RegistryKey has "Run".',
      solution: 'DeviceRegistryEvents\n| where DeviceName == "ws-06.corp.local"\n| where RegistryKey has "Run"',
      solutionExplanation: 'Confirms the malware tried to survive a reboot — a Run-key value pointing straight back at the dropped payload.',
      checks: [
        { label: 'References DeviceRegistryEvents', test: (q) => q.includes('deviceregistryevents') },
        { label: 'Filters DeviceName == ws-06.corp.local', test: (q) => q.includes('devicename') && q.includes('ws-06.corp.local') },
        { label: 'Filters RegistryKey for Run', test: (q) => q.includes('registrykey') && q.includes('run') },
      ],
    },
    {
      id: 'ex4',
      prompt: 'In DeviceNetworkEvents, find every connection on port 8443 — the command-and-control beacon.',
      hint: 'where RemotePort == 8443.',
      solution: 'DeviceNetworkEvents\n| where RemotePort == 8443',
      solutionExplanation: 'Closes the loop: the malware didn\'t just execute and persist, it actively phoned home to attacker-controlled infrastructure.',
      checks: [
        { label: 'References DeviceNetworkEvents', test: (q) => q.includes('devicenetworkevents') },
        { label: 'Filters RemotePort == 8443', test: (q) => q.includes('remoteport') && q.includes('8443') },
      ],
    },
  ],
};
