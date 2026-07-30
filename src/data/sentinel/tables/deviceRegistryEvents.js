// DeviceRegistryEvents — real Microsoft Defender for Endpoint Advanced
// Hunting table recording Windows registry modifications on onboarded
// devices — the table you check for persistence mechanisms (Run keys,
// scheduled task registration, service creation).
import { makeRng, randInt, pick, randomTimestampBetween, offsetTimestamp } from '../prng.js';
import { USERS, WORKSTATIONS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { phishingChainPattern } from '../attackPatterns.js';

const rng = makeRng(0x2eb197);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);
const itUsers = USERS.filter((u) => ['s.patel', 'o.diallo', 'a.khan'].includes(u.sam));

function baseRow(overrides) {
  return {
    Timestamp: '',
    DeviceName: '',
    ActionType: 'RegistryValueSet',
    RegistryKey: '',
    RegistryValueName: '',
    RegistryValueData: '',
    InitiatingProcessFileName: '',
    InitiatingProcessAccountName: '',
    ...overrides,
  };
}

function generateNoise() {
  const rows = [];
  for (let i = 0; i < 30; i++) {
    const user = pick(rng, itUsers.length ? itUsers : humanUsers);
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam) || pick(rng, WORKSTATIONS);
    rows.push(
      baseRow({
        Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        DeviceName: ws.name,
        ActionType: 'RegistryValueSet',
        RegistryKey: 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\CorpVPNClient',
        RegistryValueName: 'DisplayVersion',
        RegistryValueData: '4.2.1',
        InitiatingProcessFileName: 'msiexec.exe',
        InitiatingProcessAccountName: user.sam,
      }),
    );
  }
  return rows;
}

function generatePersistenceRows() {
  const { recipientSam, host, encodedCommandAt } = phishingChainPattern;
  return [
    baseRow({
      Timestamp: offsetTimestamp(encodedCommandAt, 60),
      DeviceName: host,
      ActionType: 'RegistryValueSet',
      RegistryKey: 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run',
      RegistryValueName: 'UpdateHelper',
      RegistryValueData: `rundll32.exe C:\\Users\\${recipientSam}\\AppData\\Local\\Temp\\update.dll,DllRegisterServer`,
      InitiatingProcessFileName: 'powershell.exe',
      InitiatingProcessAccountName: recipientSam,
    }),
  ];
}

const rows = [...generateNoise(), ...generatePersistenceRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'DeviceRegistryEvents',
  description:
    'A real Microsoft Defender for Endpoint Advanced Hunting table recording Windows registry modifications on onboarded devices — the table you check for persistence mechanisms like Run keys after an endpoint compromise.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the registry event occurred.' },
    { name: 'DeviceName', type: 'string', description: 'The device the registry change happened on.' },
    { name: 'ActionType', type: 'string', description: 'RegistryValueSet, RegistryKeyCreated, or RegistryKeyDeleted.' },
    { name: 'RegistryKey', type: 'string', description: 'Full registry key path.' },
    { name: 'RegistryValueName', type: 'string', description: 'Name of the registry value.' },
    { name: 'RegistryValueData', type: 'string', description: 'Data written to the registry value — for Run keys, often the persistence command itself.' },
    { name: 'InitiatingProcessFileName', type: 'string', description: 'The process that made the registry change.' },
    { name: 'InitiatingProcessAccountName', type: 'string', description: 'The account context the initiating process ran under.' },
  ],
};

export default { schema, rows };
