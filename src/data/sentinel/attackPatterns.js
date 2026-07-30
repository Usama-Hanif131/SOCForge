// Structured "story" objects threaded through the table generators.
//
// Each pattern names the exact roster entities (users/hosts/IPs/domains/
// hashes) and timestamps involved, so every table generator that touches a
// given story pulls the *same* values — e.g. the password-spray pattern's
// attacker IP is the one and only thing SigninLogs generates 8 failed
// sign-ins from, and it's the same IP AlertEvidence would cite if it
// referenced this incident. That's what makes cross-table correlation
// exercises (join, union, multi-table capstones) resolve to a real, single
// coherent answer instead of coincidental noise.
//
// Noise-vs-signal invariant: every table generator that consumes a pattern
// here is responsible for keeping its *benign* noise strictly below the
// pattern's threshold (e.g. no noise IP touches >= 5 distinct accounts,
// because the spray pattern's IP touches 8) — see the comment above each
// generator's noise loop for the specific bound it enforces.
import { userBySam, workstationOf, MALICIOUS_IPS, MALICIOUS_DOMAINS, MALWARE_HASHES } from './entities.js';

// 1. Password spray: one external IP, low-and-slow across many accounts,
// one of which succeeds — the fan-out pattern SigninLogs/SecurityEvent
// lessons teach dcount()-by-source detection against.
export const passwordSprayPattern = {
  id: 'password-spray',
  attackerIp: MALICIOUS_IPS[0], // 203.0.113.55, RO
  targetSams: ['r.chen', 't.nguyen', 'j.park', 'm.reyes', 'd.foster', 'k.brooks', 'l.wagner', 's.patel'],
  compromisedSam: 'r.chen', // the one account the spray successfully cracks
  windowStart: '2026-07-21T06:58:00Z',
  windowEnd: '2026-07-21T07:06:00Z',
  successAt: '2026-07-21T07:10:15Z',
};

// 2. Brute force: one external IP, one account, many attempts — the
// single-target counterpart to the spray, distinguished by grouping on
// TargetUserName instead of source IP.
export const bruteForcePattern = {
  id: 'brute-force',
  attackerIp: MALICIOUS_IPS[1], // 203.0.113.61, RU
  targetSam: 'j.park',
  attempts: 14,
  windowStart: '2026-07-19T22:10:00Z',
  windowEnd: '2026-07-19T22:31:00Z',
};

// 3. Impossible travel: one user, two sign-ins from geographically
// incompatible locations too close together in time to be real travel.
export const impossibleTravelPattern = {
  id: 'impossible-travel',
  sam: 'l.wagner',
  firstIp: '198.51.100.14', // home-region benign IP, Denver-ish
  firstCity: 'Denver',
  firstCountry: 'US',
  firstAt: '2026-07-23T14:02:00Z',
  secondIp: MALICIOUS_IPS[2].ip, // 203.0.113.77, CN
  secondCity: 'Unknown',
  secondCountry: 'CN',
  secondAt: '2026-07-23T14:19:00Z', // 17 minutes later — physically impossible
};

// 4. Phishing → encoded PowerShell → persistence chain. d.foster opens a
// malicious attachment, Word spawns an encoded-command PowerShell dropper,
// which reaches out to a malicious domain and drops a beacon.
export const phishingChainPattern = {
  id: 'phishing-chain',
  recipientSam: 'd.foster',
  senderAddress: 'billing@invoice-alerts-secure.net',
  subject: 'Invoice #4471 — Payment Overdue',
  networkMessageId: 'msg-ph0001',
  maliciousDomain: MALICIOUS_DOMAINS[2], // docusgn-online-verify.com
  attachmentName: 'Invoice_4471.doc',
  attachmentHash: MALWARE_HASHES.emotetLoader,
  host: workstationOf('d.foster')?.name || 'ws-06.corp.local',
  deliveredAt: '2026-07-22T13:00:40Z',
  openedAt: '2026-07-22T13:02:11Z',
  encodedCommandAt: '2026-07-22T13:02:44Z',
  beaconIp: MALICIOUS_IPS[0].ip,
  beaconAt: '2026-07-22T13:03:20Z',
};

// 5. Lateral movement: a compromised workstation account pivots host to
// host with escalating privilege, ending at a domain controller — the
// canonical "credential theft → lateral movement → domain compromise" chain.
export const lateralMovementPattern = {
  id: 'lateral-movement',
  compromisedSam: 'k.brooks',
  originHost: workstationOf('k.brooks')?.name || 'ws-07.corp.local',
  hops: [
    { host: workstationOf('k.brooks')?.name || 'ws-07.corp.local', at: '2026-07-24T02:10:00Z', action: 'credential-dump' },
    { host: 'file01.corp.local', at: '2026-07-24T02:22:00Z', action: 'lateral-logon' },
    { host: 'sql01.corp.local', at: '2026-07-24T02:41:00Z', action: 'lateral-logon' },
    { host: 'dc01.corp.local', at: '2026-07-24T03:05:00Z', action: 'lateral-logon' },
  ],
  credDumperHash: MALWARE_HASHES.credDumperLsass,
};

// 6. Threat-intel correlation: a known-bad indicator (IP + domain + hash)
// that both lives in ThreatIntelIndicators and is independently contacted /
// observed elsewhere in the telemetry, so a join against the intel table is
// the whole point of the exercise rather than a plain filter.
export const threatIntelHitPattern = {
  id: 'threat-intel-hit',
  ip: MALICIOUS_IPS[3].ip, // 203.0.113.89, NG
  domain: MALICIOUS_DOMAINS[5], // corp-vpn-portal-access.top
  hash: MALWARE_HASHES.cobaltStrikeBeacon,
  victimSam: 'f.rossi',
  host: workstationOf('f.rossi')?.name || 'ws-20.corp.local',
  contactedAt: '2026-07-25T09:44:00Z',
  indicatorSource: 'MSTI',
};

// 7. Kerberoasting: one already-compromised account requests TGS service
// tickets for several different service accounts back-to-back, all with
// weak RC4 encryption instead of the tenant's normal AES256 — the real IOC
// is the RC4 downgrade plus the fan-out across distinct ServiceNames from
// one requesting account, not ticket lifetime.
export const kerberoastingPattern = {
  id: 'kerberoasting',
  requestingSam: 'r.chen', // already-compromised account requests the tickets
  serviceSams: ['svc_sql', 'svc_web', 'svc_backup'],
  encryptionType: '0x17', // RC4-HMAC — normal baseline uses 0x12 (AES256)
  windowStart: '2026-07-24T09:15:00Z',
  windowEnd: '2026-07-24T09:18:30Z',
};

// 8. Golden ticket: a forged TGT with an abnormally long lifetime (years,
// not the domain's normal ~10h max ticket lifetime) — the signature Golden
// Ticket IOC, same shape as the dedicated Golden Ticket scenario lab.
export const goldenTicketPattern = {
  id: 'golden-ticket',
  sam: 'svc_backup', // forged for a high-privilege service account
  ticketLifetimeHours: 87600, // 10 years
  encryptionType: '0x17',
  at: '2026-07-25T23:41:10Z',
};

// 9. Privilege escalation: right after the lateral-movement compromise
// reaches the DC, the attacker adds their foothold account to a
// high-privilege role and plants a service principal credential for
// persistence — the AuditLogs-side signal of the same incident.
export const privilegeEscalationPattern = {
  id: 'privilege-escalation',
  actorSam: 'k.brooks', // the compromised account performing the escalation
  targetRole: 'Global Administrator',
  servicePrincipalName: 'corp-reporting-connector',
  at: '2026-07-24T03:12:00Z',
  credentialAddedAt: '2026-07-24T03:14:30Z',
};

// 10. Bulk phishing campaign: one external sender blasts the same
// malicious-link email to many recipients at once — the fan-out pattern
// email-security lessons teach dcount(recipient)-by-sender detection
// against, same shape as the password-spray pattern but on the email side.
export const bulkPhishingCampaignPattern = {
  id: 'bulk-phishing-campaign',
  senderAddress: 'accounts-security@micros0ft-verify.com',
  subject: 'Action Required: Verify Your Account Within 24 Hours',
  maliciousDomain: MALICIOUS_DOMAINS[0], // micros0ft-verify.com
  recipientSams: ['a.silva', 'j.park', 'm.reyes', 'e.moreau', 'p.novak', 'h.kim', 'c.dubois', 'n.ivanov', 'g.santos'],
  networkMessageIds: ['msg-bp0001', 'msg-bp0002', 'msg-bp0003', 'msg-bp0004', 'msg-bp0005', 'msg-bp0006', 'msg-bp0007', 'msg-bp0008', 'msg-bp0009'],
  windowStart: '2026-07-20T11:00:00Z',
};

// 11. Reconnaissance: right before the lateral-movement credential dump,
// the compromised account enumerates privileged group membership — the
// directory-query recon step that precedes almost every real lateral
// movement chain, and IdentityQueryEvents' whole reason to exist.
export const reconPattern = {
  id: 'recon',
  sam: 'k.brooks',
  queries: [
    { queryType: 'SAMR', query: 'EnumDomainGroups: Domain Admins' },
    { queryType: 'LDAP', query: '(&(objectClass=user)(adminCount=1))' },
    { queryType: 'SAMR', query: 'EnumGroupMembers: Domain Admins' },
  ],
  windowStart: '2026-07-24T02:03:00Z',
};
