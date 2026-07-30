// DeviceLogonEvents — real Microsoft Defender for Endpoint Advanced Hunting
// table recording logon attempts on onboarded devices — the endpoint-side
// view of authentication, complementary to SecurityEvent's DC-side view.
import { makeRng, randInt, randomTimestampBetween, offsetTimestamp } from '../prng.js';
import { USERS, WORKSTATIONS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { lateralMovementPattern } from '../attackPatterns.js';

const rng = makeRng(0x109011);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    Timestamp: '',
    DeviceName: '',
    ActionType: 'LogonSuccess',
    AccountName: '',
    AccountDomain: 'CORP',
    LogonType: 'Interactive',
    RemoteIP: '',
    IsLocalAdmin: false,
    ...overrides,
  };
}

function generateNoise() {
  const rows = [];
  for (const user of humanUsers) {
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const count = randInt(rng, 10, 18);
    for (let i = 0; i < count; i++) {
      rows.push(
        baseRow({
          Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
          DeviceName: ws.name,
          ActionType: 'LogonSuccess',
          AccountName: user.sam,
          LogonType: 'Interactive',
          RemoteIP: '',
          IsLocalAdmin: false,
        }),
      );
    }
  }
  return rows;
}

function generateLateralMovementRows() {
  const { compromisedSam, hops } = lateralMovementPattern;
  const originIp = WORKSTATIONS.find((w) => w.owner === compromisedSam)?.ip;
  return hops
    .filter((h) => h.action === 'lateral-logon')
    .map((hop) =>
      baseRow({
        Timestamp: offsetTimestamp(hop.at, 5),
        DeviceName: hop.host,
        ActionType: 'LogonSuccess',
        AccountName: compromisedSam,
        LogonType: 'Network',
        RemoteIP: originIp,
        IsLocalAdmin: true,
      }),
    );
}

const rows = [...generateNoise(), ...generateLateralMovementRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'DeviceLogonEvents',
  description:
    'A real Microsoft Defender for Endpoint Advanced Hunting table recording logon attempts on onboarded devices — the endpoint-side view of authentication, useful for spotting lateral movement (a network logon to a server that account never normally touches).',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the logon occurred.' },
    { name: 'DeviceName', type: 'string', description: 'The device logged into.' },
    { name: 'ActionType', type: 'string', description: 'LogonSuccess or LogonFailed.' },
    { name: 'AccountName', type: 'string', description: 'The account that logged on.' },
    { name: 'AccountDomain', type: 'string', description: 'The domain of the account.' },
    { name: 'LogonType', type: 'string', description: 'Interactive, Network, RemoteInteractive, Service, or Batch.' },
    { name: 'RemoteIP', type: 'string', description: 'Source IP for Network/RemoteInteractive logons (blank for local Interactive logons).' },
    { name: 'IsLocalAdmin', type: 'bool', description: 'Whether the logging-on account has local administrator rights on this device.' },
  ],
};

export default { schema, rows };
