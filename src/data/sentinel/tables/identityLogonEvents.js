// IdentityLogonEvents — real Microsoft Defender for Identity Advanced
// Hunting table recording authentication activity observed directly on the
// domain controller network traffic (not just the Windows event log) —
// catches protocol-level anomalies like unexpected NTLM use where Kerberos
// is the norm.
import { makeRng, randInt, offsetTimestamp, randomTimestampBetween } from '../prng.js';
import { USERS, WORKSTATIONS, DOMAIN_CONTROLLERS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { lateralMovementPattern } from '../attackPatterns.js';

const rng = makeRng(0x1de17179);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    Timestamp: '',
    ActionType: 'LogonSuccess',
    AccountUpn: '',
    DeviceName: '',
    Protocol: 'Kerberos',
    IPAddress: '',
    IsLocalAdmin: false,
    ...overrides,
  };
}

function generateNoise() {
  const rows = [];
  for (const user of humanUsers) {
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const count = randInt(rng, 5, 10);
    for (let i = 0; i < count; i++) {
      rows.push(
        baseRow({
          Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
          ActionType: 'LogonSuccess',
          AccountUpn: user.upn,
          DeviceName: DOMAIN_CONTROLLERS[0].name,
          Protocol: 'Kerberos',
          IPAddress: ws.ip,
          IsLocalAdmin: false,
        }),
      );
    }
  }
  return rows;
}

function generateLateralMovementRows() {
  const { compromisedSam, hops } = lateralMovementPattern;
  const user = humanUsers.find((u) => u.sam === compromisedSam);
  const originIp = WORKSTATIONS.find((w) => w.owner === compromisedSam)?.ip;
  return hops
    .filter((h) => h.action === 'lateral-logon')
    .map((hop) =>
      baseRow({
        Timestamp: offsetTimestamp(hop.at, 8),
        ActionType: 'LogonSuccess',
        AccountUpn: user.upn,
        DeviceName: hop.host,
        Protocol: 'NTLM',
        IPAddress: originIp,
        IsLocalAdmin: true,
      }),
    );
}

const rows = [...generateNoise(), ...generateLateralMovementRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'IdentityLogonEvents',
  description:
    'A real Microsoft Defender for Identity Advanced Hunting table recording authentication activity observed on domain controller network traffic — catches protocol-level anomalies like a Kerberos-only environment suddenly seeing NTLM, a classic lateral-movement/pass-the-hash tell.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the logon was observed.' },
    { name: 'ActionType', type: 'string', description: 'LogonSuccess or LogonFailed.' },
    { name: 'AccountUpn', type: 'string', description: 'UPN of the authenticating account.' },
    { name: 'DeviceName', type: 'string', description: 'The device/resource being authenticated to.' },
    { name: 'Protocol', type: 'string', description: 'Kerberos (normal) or NTLM (worth scrutiny in a Kerberos-first environment).' },
    { name: 'IPAddress', type: 'string', description: 'Source IP of the authentication attempt.' },
    { name: 'IsLocalAdmin', type: 'bool', description: 'Whether the account has local admin rights on the target device.' },
  ],
};

export default { schema, rows };
