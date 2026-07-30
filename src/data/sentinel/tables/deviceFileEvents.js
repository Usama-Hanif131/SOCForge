// DeviceFileEvents — real Microsoft Defender for Endpoint Advanced Hunting
// table recording file system activity (creation, modification, deletion,
// rename) on onboarded devices.
import { makeRng, randInt, pick, randomTimestampBetween, offsetTimestamp } from '../prng.js';
import { USERS, WORKSTATIONS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { phishingChainPattern, lateralMovementPattern } from '../attackPatterns.js';

const rng = makeRng(0xf11e79);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    Timestamp: '',
    DeviceName: '',
    ActionType: 'FileCreated',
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

const benignFiles = [
  { name: 'Quarterly_Report.xlsx', folder: 'C:\\Users\\%USERNAME%\\Documents', proc: 'excel.exe' },
  { name: 'meeting_notes.docx', folder: 'C:\\Users\\%USERNAME%\\Documents', proc: 'winword.exe' },
  { name: 'invoice_scan.pdf', folder: 'C:\\Users\\%USERNAME%\\Downloads', proc: 'chrome.exe' },
  { name: 'presentation.pptx', folder: 'C:\\Users\\%USERNAME%\\Documents', proc: 'powerpnt.exe' },
];

function generateNoise() {
  const rows = [];
  for (const user of humanUsers) {
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const count = randInt(rng, 5, 10);
    for (let i = 0; i < count; i++) {
      const file = pick(rng, benignFiles);
      rows.push(
        baseRow({
          Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
          DeviceName: ws.name,
          ActionType: pick(rng, ['FileCreated', 'FileModified']),
          FileName: file.name,
          FolderPath: file.folder.replace('%USERNAME%', user.sam),
          SHA256: fakeSha256(rng),
          InitiatingProcessFileName: file.proc,
          InitiatingProcessAccountName: user.sam,
        }),
      );
    }
  }
  return rows;
}

function generatePhishingChainRows() {
  const { recipientSam, host, attachmentName, attachmentHash, deliveredAt, encodedCommandAt } = phishingChainPattern;
  return [
    baseRow({
      Timestamp: offsetTimestamp(deliveredAt, 20),
      DeviceName: host,
      ActionType: 'FileCreated',
      FileName: attachmentName,
      FolderPath: `C:\\Users\\${recipientSam}\\AppData\\Local\\Microsoft\\Outlook\\${attachmentName}`,
      SHA256: attachmentHash,
      InitiatingProcessFileName: 'outlook.exe',
      InitiatingProcessAccountName: recipientSam,
    }),
    baseRow({
      Timestamp: offsetTimestamp(encodedCommandAt, 20),
      DeviceName: host,
      ActionType: 'FileCreated',
      FileName: 'update.dll',
      FolderPath: `C:\\Users\\${recipientSam}\\AppData\\Local\\Temp\\update.dll`,
      SHA256: fakeSha256(rng),
      InitiatingProcessFileName: 'powershell.exe',
      InitiatingProcessAccountName: recipientSam,
    }),
  ];
}

function generateLateralMovementRows() {
  const { compromisedSam, originHost, hops, credDumperHash } = lateralMovementPattern;
  const dumpHop = hops.find((h) => h.action === 'credential-dump');
  return [
    baseRow({
      Timestamp: offsetTimestamp(dumpHop.at, 15),
      DeviceName: originHost,
      ActionType: 'FileCreated',
      FileName: 'lsass.dmp',
      FolderPath: 'C:\\Users\\Public\\lsass.dmp',
      SHA256: credDumperHash,
      InitiatingProcessFileName: 'procdump64.exe',
      InitiatingProcessAccountName: compromisedSam,
    }),
  ];
}

const rows = [...generateNoise(), ...generatePhishingChainRows(), ...generateLateralMovementRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'DeviceFileEvents',
  description:
    'A real Microsoft Defender for Endpoint Advanced Hunting table recording file system activity (creation, modification, deletion) on onboarded devices — used to catch dropped payloads, credential-dump output files, and staged exfiltration.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the file event occurred.' },
    { name: 'DeviceName', type: 'string', description: 'The device the file event happened on.' },
    { name: 'ActionType', type: 'string', description: 'FileCreated, FileModified, FileDeleted, or FileRenamed.' },
    { name: 'FileName', type: 'string', description: 'Name of the file.' },
    { name: 'FolderPath', type: 'string', description: 'Full path of the file.' },
    { name: 'SHA256', type: 'string', description: 'Hash of the file.' },
    { name: 'InitiatingProcessFileName', type: 'string', description: 'The process that created/modified the file.' },
    { name: 'InitiatingProcessAccountName', type: 'string', description: 'The account context the initiating process ran under.' },
  ],
};

export default { schema, rows };
