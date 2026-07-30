// Shared entity roster for the centralized Sentinel data layer.
//
// Every table generator in src/data/sentinel/tables/*.js imports from here
// instead of inventing its own usernames/hosts/IPs. That's what makes
// cross-table hunting exercises (join SigninLogs to AuditLogs, correlate
// DeviceLogonEvents with DeviceProcessEvents, etc.) feel real: the same
// r.chen@corp.onmicrosoft.com / WS-07 / 203.0.113.55 recur across every
// table that would plausibly mention them, the same way a real tenant's
// telemetry does.
import { makeRng } from './prng.js';

const rng = makeRng(0xc0ffee);

export const TENANT_DOMAIN = 'corp.onmicrosoft.com';
export const AD_DOMAIN = 'CORP';
export const ON_PREM_DOMAIN = 'corp.local';

// Human users. homeCity/homeCountry/homeIp model each person's normal
// working pattern — the baseline every anomaly-detection exercise
// (impossible travel, off-hours logon, unfamiliar sign-in properties) is
// measured against.
export const USERS = [
  { sam: 'a.silva', upn: 'a.silva@corp.onmicrosoft.com', displayName: 'Ana Silva', dept: 'Finance', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.41', isServiceAccount: false },
  { sam: 'r.chen', upn: 'r.chen@corp.onmicrosoft.com', displayName: 'Ray Chen', dept: 'Engineering', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.42', isServiceAccount: false },
  { sam: 't.nguyen', upn: 't.nguyen@corp.onmicrosoft.com', displayName: 'Tam Nguyen', dept: 'Engineering', homeCity: 'Seattle', homeCountry: 'US', homeIp: '10.10.10.43', isServiceAccount: false },
  { sam: 'j.park', upn: 'j.park@corp.onmicrosoft.com', displayName: 'Jin Park', dept: 'Sales', homeCity: 'Seattle', homeCountry: 'US', homeIp: '10.10.10.44', isServiceAccount: false },
  { sam: 'm.reyes', upn: 'm.reyes@corp.onmicrosoft.com', displayName: 'Mia Reyes', dept: 'HR', homeCity: 'Chicago', homeCountry: 'US', homeIp: '10.10.10.45', isServiceAccount: false },
  { sam: 'd.foster', upn: 'd.foster@corp.onmicrosoft.com', displayName: 'Dana Foster', dept: 'Marketing', homeCity: 'Chicago', homeCountry: 'US', homeIp: '10.10.10.46', isServiceAccount: false },
  { sam: 'k.brooks', upn: 'k.brooks@corp.onmicrosoft.com', displayName: 'Kevin Brooks', dept: 'Engineering', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.47', isServiceAccount: false },
  { sam: 'l.wagner', upn: 'l.wagner@corp.onmicrosoft.com', displayName: 'Lena Wagner', dept: 'Finance', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.48', isServiceAccount: false },
  { sam: 's.patel', upn: 's.patel@corp.onmicrosoft.com', displayName: 'Sana Patel', dept: 'IT', homeCity: 'Denver', homeCountry: 'US', homeIp: '10.10.10.49', isServiceAccount: false },
  { sam: 'o.diallo', upn: 'o.diallo@corp.onmicrosoft.com', displayName: 'Omar Diallo', dept: 'IT', homeCity: 'Denver', homeCountry: 'US', homeIp: '10.10.10.50', isServiceAccount: false },
  { sam: 'e.moreau', upn: 'e.moreau@corp.onmicrosoft.com', displayName: 'Elise Moreau', dept: 'Legal', homeCity: 'Chicago', homeCountry: 'US', homeIp: '10.10.10.51', isServiceAccount: false },
  { sam: 'p.novak', upn: 'p.novak@corp.onmicrosoft.com', displayName: 'Petr Novak', dept: 'Sales', homeCity: 'Denver', homeCountry: 'US', homeIp: '10.10.10.52', isServiceAccount: false },
  { sam: 'h.kim', upn: 'h.kim@corp.onmicrosoft.com', displayName: 'Hana Kim', dept: 'Engineering', homeCity: 'Seattle', homeCountry: 'US', homeIp: '10.10.10.53', isServiceAccount: false },
  { sam: 'b.osei', upn: 'b.osei@corp.onmicrosoft.com', displayName: 'Ben Osei', dept: 'Executive', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.54', isServiceAccount: false },
  { sam: 'c.dubois', upn: 'c.dubois@corp.onmicrosoft.com', displayName: 'Camille Dubois', dept: 'Marketing', homeCity: 'Chicago', homeCountry: 'US', homeIp: '10.10.10.55', isServiceAccount: false },
  { sam: 'w.oconnor', upn: 'w.oconnor@corp.onmicrosoft.com', displayName: 'Will O’Connor', dept: 'HR', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.56', isServiceAccount: false },
  { sam: 'n.ivanov', upn: 'n.ivanov@corp.onmicrosoft.com', displayName: 'Nadia Ivanova', dept: 'Finance', homeCity: 'Denver', homeCountry: 'US', homeIp: '10.10.10.57', isServiceAccount: false },
  { sam: 'g.santos', upn: 'g.santos@corp.onmicrosoft.com', displayName: 'Gabriel Santos', dept: 'Sales', homeCity: 'Seattle', homeCountry: 'US', homeIp: '10.10.10.58', isServiceAccount: false },
  { sam: 'a.khan', upn: 'a.khan@corp.onmicrosoft.com', displayName: 'Amara Khan', dept: 'IT', homeCity: 'Denver', homeCountry: 'US', homeIp: '10.10.10.59', isServiceAccount: false },
  { sam: 'f.rossi', upn: 'f.rossi@corp.onmicrosoft.com', displayName: 'Franco Rossi', dept: 'Engineering', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.60', isServiceAccount: false },
  { sam: 'svc_backup', upn: 'svc_backup@corp.onmicrosoft.com', displayName: 'Backup Service Account', dept: 'IT', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.10', isServiceAccount: true },
  { sam: 'svc_sql', upn: 'svc_sql@corp.onmicrosoft.com', displayName: 'SQL Service Account', dept: 'IT', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.11', isServiceAccount: true },
  { sam: 'svc_web', upn: 'svc_web@corp.onmicrosoft.com', displayName: 'Web App Service Account', dept: 'IT', homeCity: 'Austin', homeCountry: 'US', homeIp: '10.10.10.12', isServiceAccount: true },
];

export function userBySam(sam) {
  return USERS.find((u) => u.sam === sam);
}

// Domain-joined hosts: two DCs, a handful of servers, and one workstation
// per human user (service accounts don't get a personal workstation).
export const DOMAIN_CONTROLLERS = [
  { name: 'DC01.corp.local', ip: '10.10.10.1', role: 'DomainController' },
  { name: 'DC02.corp.local', ip: '10.10.10.2', role: 'DomainController' },
];

export const SERVERS = [
  { name: 'sql01.corp.local', ip: '10.10.10.20', role: 'DatabaseServer' },
  { name: 'app01.corp.local', ip: '10.10.10.21', role: 'AppServer' },
  { name: 'file01.corp.local', ip: '10.10.10.22', role: 'FileServer' },
  { name: 'web01.corp.local', ip: '10.10.10.23', role: 'WebServer' },
];

export const WORKSTATIONS = USERS.filter((u) => !u.isServiceAccount).map((u, i) => ({
  name: `ws-${String(i + 1).padStart(2, '0')}.corp.local`,
  ip: u.homeIp,
  role: 'Workstation',
  owner: u.sam,
}));

export const ALL_HOSTS = [...DOMAIN_CONTROLLERS, ...SERVERS, ...WORKSTATIONS];

export function workstationOf(sam) {
  return WORKSTATIONS.find((w) => w.owner === sam);
}

// External IP pools. Every octet below uses the IANA/RFC 5737 documentation
// ranges (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24) — real-looking,
// guaranteed never to route to an actual host, the same convention already
// used by the scenario labs and the original kql.js sample data.
export const BENIGN_REMOTE_IPS = [
  { ip: '198.51.100.11', city: 'Austin', country: 'US' },
  { ip: '198.51.100.12', city: 'Seattle', country: 'US' },
  { ip: '198.51.100.13', city: 'Chicago', country: 'US' },
  { ip: '198.51.100.14', city: 'Denver', country: 'US' },
  { ip: '192.0.2.30', city: 'Austin', country: 'US' },
];

export const MALICIOUS_IPS = [
  { ip: '203.0.113.55', city: 'Unknown', country: 'RO' },
  { ip: '203.0.113.61', city: 'Unknown', country: 'RU' },
  { ip: '203.0.113.77', city: 'Unknown', country: 'CN' },
  { ip: '203.0.113.89', city: 'Unknown', country: 'NG' },
  { ip: '192.0.2.99', city: 'Unknown', country: 'RU' },
];

export const LEGIT_APPS = [
  'Office 365 Exchange Online',
  'Office 365 SharePoint Online',
  'Microsoft Teams',
  'Salesforce',
  'Okta',
  'GitHub Enterprise',
];

export const LEGIT_DOMAINS = ['sharepoint.com', 'okta.com', 'salesforce.com', 'zoom.us', 'slack.com', 'github.com', 'docusign.com'];

// Lookalike / typosquat domains used by the phishing + threat-intel attack
// patterns — deliberately fake, never registrable-looking-real brands, just
// enough visual similarity to teach the pattern-recognition concept.
export const MALICIOUS_DOMAINS = [
  'micros0ft-verify.com',
  'secure-0ffice365-login.net',
  'docusgn-online-verify.com',
  'paypa1-account-secure.net',
  'update-adobe-flashplayer.info',
  'corp-vpn-portal-access.top',
];

// Fake SHA256-shaped hashes reused across DeviceFileEvents, DeviceProcessEvents,
// EmailAttachmentInfo, AlertEvidence and ThreatIntelIndicators so a hash
// pivot genuinely resolves to the same "malware family" everywhere it appears.
export const MALWARE_HASHES = {
  emotetLoader: '221608d1df1262559e6416acb37d114b0e6c4308e30fcde50b979548f64d709f',
  cobaltStrikeBeacon: '7a9c3e1b2f4d5e6a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a',
  credDumperLsass: '3f2504e04f8964951c0dc3d0edd7e5f9a3f2504e04f8964951c0dc3d0edd7e5',
  ransomwarePayload: 'bb1a2c3d4e5f60718293a4b5c6d7e8f9012345678901234567890abcdef1234',
};

// Dataset time window: everything is generated as if "now" were this fixed
// instant, spanning the 30 days before it. Fixed (not Date.now()) for the
// same determinism reason as the rest of this module — see prng.js.
export const NOW_ISO = '2026-07-26T18:00:00Z';
export const RANGE_START_ISO = '2026-06-26T00:00:00Z';

export { rng as entityRng };
