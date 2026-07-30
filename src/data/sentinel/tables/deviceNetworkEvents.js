// DeviceNetworkEvents — real Microsoft Defender for Endpoint Advanced
// Hunting table recording network connection attempts made by processes on
// onboarded devices.
import { makeRng, randInt, pick, randomTimestampBetween, offsetTimestamp } from '../prng.js';
import { USERS, WORKSTATIONS, LEGIT_DOMAINS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { phishingChainPattern, threatIntelHitPattern } from '../attackPatterns.js';

const rng = makeRng(0xde7ec7);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    Timestamp: '',
    DeviceName: '',
    ActionType: 'ConnectionSuccess',
    RemoteIP: '',
    RemotePort: 443,
    RemoteUrl: '',
    LocalIP: '',
    InitiatingProcessFileName: 'chrome.exe',
    ...overrides,
  };
}

function generateNoise() {
  const rows = [];
  for (const user of humanUsers) {
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const count = randInt(rng, 8, 15);
    for (let i = 0; i < count; i++) {
      const domain = pick(rng, LEGIT_DOMAINS);
      rows.push(
        baseRow({
          Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
          DeviceName: ws.name,
          ActionType: 'ConnectionSuccess',
          RemoteIP: `104.16.${randInt(rng, 1, 254)}.${randInt(rng, 1, 254)}`,
          RemotePort: 443,
          RemoteUrl: domain,
          LocalIP: ws.ip,
          InitiatingProcessFileName: pick(rng, ['chrome.exe', 'Teams.exe', 'outlook.exe']),
        }),
      );
    }
  }
  return rows;
}

function generatePhishingBeaconRows() {
  const { host, beaconIp, beaconAt } = phishingChainPattern;
  return [
    baseRow({
      Timestamp: beaconAt,
      DeviceName: host,
      ActionType: 'ConnectionSuccess',
      RemoteIP: beaconIp,
      RemotePort: 8443,
      RemoteUrl: '',
      LocalIP: WORKSTATIONS.find((w) => w.name === host)?.ip || '10.10.10.99',
      InitiatingProcessFileName: 'rundll32.exe',
    }),
    baseRow({
      Timestamp: offsetTimestamp(beaconAt, 300),
      DeviceName: host,
      ActionType: 'ConnectionSuccess',
      RemoteIP: beaconIp,
      RemotePort: 8443,
      RemoteUrl: '',
      LocalIP: WORKSTATIONS.find((w) => w.name === host)?.ip || '10.10.10.99',
      InitiatingProcessFileName: 'rundll32.exe',
    }),
  ];
}

function generateThreatIntelHitRows() {
  const { ip, domain, victimSam, host, contactedAt } = threatIntelHitPattern;
  return [
    baseRow({
      Timestamp: contactedAt,
      DeviceName: host,
      ActionType: 'ConnectionSuccess',
      RemoteIP: ip,
      RemotePort: 443,
      RemoteUrl: domain,
      LocalIP: WORKSTATIONS.find((w) => w.owner === victimSam)?.ip || '10.10.10.98',
      InitiatingProcessFileName: 'svchost.exe',
    }),
  ];
}

const rows = [...generateNoise(), ...generatePhishingBeaconRows(), ...generateThreatIntelHitRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'DeviceNetworkEvents',
  description:
    'A real Microsoft Defender for Endpoint Advanced Hunting table recording network connection attempts made by processes on onboarded devices — the table you pivot to from a suspicious process to see what it phoned home to.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the connection attempt occurred.' },
    { name: 'DeviceName', type: 'string', description: 'The device that initiated the connection.' },
    { name: 'ActionType', type: 'string', description: 'ConnectionSuccess, ConnectionFailed, or ConnectionRequest.' },
    { name: 'RemoteIP', type: 'string', description: 'Destination IP address.' },
    { name: 'RemotePort', type: 'int', description: 'Destination port.' },
    { name: 'RemoteUrl', type: 'string', description: 'Destination domain, if resolved.' },
    { name: 'LocalIP', type: 'string', description: 'Source (device) IP address.' },
    { name: 'InitiatingProcessFileName', type: 'string', description: 'The process that made the connection.' },
  ],
};

export default { schema, rows };
