// DeviceImageLoadEvents — real Microsoft Defender for Endpoint Advanced
// Hunting table recording DLL/module loads on onboarded devices — useful
// for catching DLL side-loading and in-process payloads that never show up
// as their own process.
import { makeRng, randInt, pick, randomTimestampBetween, offsetTimestamp } from '../prng.js';
import { USERS, WORKSTATIONS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { phishingChainPattern } from '../attackPatterns.js';

const rng = makeRng(0x10ad10);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    Timestamp: '',
    DeviceName: '',
    FileName: '',
    FolderPath: '',
    SHA256: '',
    InitiatingProcessFileName: '',
    InitiatingProcessAccountName: '',
    ...overrides,
  };
}

function fakeSha256(rng2) {
  const chars = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 64; i++) out += chars[Math.floor(rng2() * 16)];
  return out;
}

const benignDlls = ['mfc140u.dll', 'vcruntime140.dll', 'msvcp140.dll', 'edgegdi.dll'];

function generateNoise() {
  const rows = [];
  for (const user of humanUsers) {
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const count = randInt(rng, 4, 8);
    for (let i = 0; i < count; i++) {
      rows.push(
        baseRow({
          Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
          DeviceName: ws.name,
          FileName: pick(rng, benignDlls),
          FolderPath: `C:\\Windows\\System32\\${pick(rng, benignDlls)}`,
          SHA256: fakeSha256(rng),
          InitiatingProcessFileName: 'chrome.exe',
          InitiatingProcessAccountName: user.sam,
        }),
      );
    }
  }
  return rows;
}

function generatePhishingChainRows() {
  const { recipientSam, host, encodedCommandAt } = phishingChainPattern;
  return [
    baseRow({
      Timestamp: offsetTimestamp(encodedCommandAt, 45),
      DeviceName: host,
      FileName: 'update.dll',
      FolderPath: `C:\\Users\\${recipientSam}\\AppData\\Local\\Temp\\update.dll`,
      SHA256: fakeSha256(rng),
      InitiatingProcessFileName: 'rundll32.exe',
      InitiatingProcessAccountName: recipientSam,
    }),
  ];
}

const rows = [...generateNoise(), ...generatePhishingChainRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'DeviceImageLoadEvents',
  description:
    'A real Microsoft Defender for Endpoint Advanced Hunting table recording DLL/module loads on onboarded devices — catches in-process payloads and DLL side-loading that never appear as their own process in DeviceProcessEvents.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the module was loaded.' },
    { name: 'DeviceName', type: 'string', description: 'The device the load happened on.' },
    { name: 'FileName', type: 'string', description: 'Name of the loaded DLL/module.' },
    { name: 'FolderPath', type: 'string', description: 'Full path of the loaded file.' },
    { name: 'SHA256', type: 'string', description: 'Hash of the loaded file.' },
    { name: 'InitiatingProcessFileName', type: 'string', description: 'The process that loaded this module.' },
    { name: 'InitiatingProcessAccountName', type: 'string', description: 'The account context the process ran under.' },
  ],
};

export default { schema, rows };
