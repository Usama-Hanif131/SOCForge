// SecurityEvent — real Microsoft Sentinel / Log Analytics table populated by
// the Azure Monitor Agent forwarding Windows Security event log data from
// domain-joined machines.
import { makeRng, randInt, pick, randomTimestampBetween, randomOffsetTimestamp } from '../prng.js';
import {
  USERS,
  DOMAIN_CONTROLLERS,
  WORKSTATIONS,
  AD_DOMAIN,
  NOW_ISO,
  RANGE_START_ISO,
} from '../entities.js';
import {
  passwordSprayPattern,
  bruteForcePattern,
  kerberoastingPattern,
  goldenTicketPattern,
  lateralMovementPattern,
} from '../attackPatterns.js';

const rng = makeRng(0x5ec0e1);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    TimeGenerated: '',
    Computer: DOMAIN_CONTROLLERS[0].name,
    EventID: 4624,
    Activity: '4624 - An account was successfully logged on.',
    Account: '',
    TargetUserName: '',
    TargetDomainName: AD_DOMAIN,
    LogonType: 3,
    IpAddress: '10.10.10.1',
    WorkstationName: '',
    ServiceName: '',
    TicketEncryptionType: '',
    ...overrides,
  };
}

function generateNoise() {
  const rows = [];

  // Benign successful interactive logons: each user logs into their own
  // workstation a handful of times over the window. Bound: no IP here is
  // ever reused by more than one account, so it never competes with the
  // password-spray IP's dcount(TargetUserName) signal.
  for (const user of humanUsers) {
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const logons = randInt(rng, 8, 16);
    for (let i = 0; i < logons; i++) {
      const t = randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO);
      rows.push(
        baseRow({
          TimeGenerated: t,
          Computer: ws.name,
          EventID: 4624,
          Activity: '4624 - An account was successfully logged on.',
          Account: `${AD_DOMAIN}\\${user.sam}`,
          TargetUserName: user.sam,
          LogonType: 2,
          IpAddress: ws.ip,
          WorkstationName: ws.name.split('.')[0].toUpperCase(),
        }),
      );
    }
  }

  // Benign occasional typo'd failed logons — each user fat-fingers their
  // own password from their own workstation once or twice. Bound: each
  // TargetUserName here gets at most 2 failures total, well under any
  // per-account threshold an exercise would set, and each failure comes
  // from a distinct legitimate workstation IP, never the spray/brute-force
  // attacker IPs.
  for (const user of humanUsers) {
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const failures = randInt(rng, 0, 2);
    for (let i = 0; i < failures; i++) {
      const t = randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO);
      rows.push(
        baseRow({
          TimeGenerated: t,
          Computer: DOMAIN_CONTROLLERS[0].name,
          EventID: 4625,
          Activity: '4625 - An account failed to log on.',
          Account: `${AD_DOMAIN}\\${user.sam}`,
          TargetUserName: user.sam,
          LogonType: 3,
          IpAddress: ws.ip,
          WorkstationName: ws.name.split('.')[0].toUpperCase(),
        }),
      );
    }
  }

  // Benign special-privilege assignments (4672) tied to real admin logons.
  for (let i = 0; i < 12; i++) {
    const user = pick(rng, humanUsers);
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    rows.push(
      baseRow({
        TimeGenerated: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        Computer: ws.name,
        EventID: 4672,
        Activity: '4672 - Special privileges assigned to new logon.',
        Account: `${AD_DOMAIN}\\${user.sam}`,
        TargetUserName: user.sam,
        LogonType: 2,
        IpAddress: ws.ip,
        WorkstationName: ws.name.split('.')[0].toUpperCase(),
      }),
    );
  }

  // Benign Kerberos service ticket requests (4768 TGT, 4769 TGS), normal
  // AES256 encryption, normal ~10h lifetime. Bound: encryption is always
  // 0x12 here, never 0x17, and each requesting account only ever touches
  // one ServiceName — keeps the Kerberoasting fan-out pattern unambiguous.
  const services = ['MSSQLSvc/sql01.corp.local:1433', 'HTTP/app01.corp.local', 'CIFS/file01.corp.local'];
  for (let i = 0; i < 40; i++) {
    const user = pick(rng, humanUsers);
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const isTgt = rng() < 0.5;
    rows.push(
      baseRow({
        TimeGenerated: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        Computer: DOMAIN_CONTROLLERS[0].name,
        EventID: isTgt ? 4768 : 4769,
        Activity: isTgt ? '4768 - A Kerberos authentication ticket (TGT) was requested.' : '4769 - A Kerberos service ticket was requested.',
        Account: `${AD_DOMAIN}\\${user.sam}`,
        TargetUserName: user.sam,
        LogonType: 3,
        IpAddress: ws.ip,
        WorkstationName: ws.name.split('.')[0].toUpperCase(),
        ServiceName: isTgt ? 'krbtgt' : pick(rng, services),
        TicketEncryptionType: '0x12',
      }),
    );
  }

  return rows;
}

function generatePasswordSprayRows() {
  const { attackerIp, targetSams, compromisedSam, windowStart, windowEnd, successAt } = passwordSprayPattern;
  const rows = targetSams.map((sam, i) =>
    baseRow({
      TimeGenerated: randomOffsetTimestamp(rng, windowStart, i * 12, i * 12 + 8),
      Computer: DOMAIN_CONTROLLERS[0].name,
      EventID: 4625,
      Activity: '4625 - An account failed to log on.',
      Account: `${AD_DOMAIN}\\${sam}`,
      TargetUserName: sam,
      LogonType: 3,
      IpAddress: attackerIp.ip,
      WorkstationName: 'UNKNOWN',
    }),
  );
  rows.push(
    baseRow({
      TimeGenerated: successAt,
      Computer: WORKSTATIONS.find((w) => w.owner === compromisedSam).name,
      EventID: 4624,
      Activity: '4624 - An account was successfully logged on.',
      Account: `${AD_DOMAIN}\\${compromisedSam}`,
      TargetUserName: compromisedSam,
      LogonType: 3,
      IpAddress: attackerIp.ip,
      WorkstationName: 'UNKNOWN',
    }),
  );
  return rows;
}

function generateBruteForceRows() {
  const { attackerIp, targetSam, attempts, windowStart } = bruteForcePattern;
  const rows = [];
  for (let i = 0; i < attempts; i++) {
    rows.push(
      baseRow({
        TimeGenerated: randomOffsetTimestamp(rng, windowStart, i * 90, i * 90 + 30),
        Computer: DOMAIN_CONTROLLERS[0].name,
        EventID: 4625,
        Activity: '4625 - An account failed to log on.',
        Account: `${AD_DOMAIN}\\${targetSam}`,
        TargetUserName: targetSam,
        LogonType: 3,
        IpAddress: attackerIp.ip,
        WorkstationName: 'UNKNOWN',
      }),
    );
  }
  return rows;
}

function generateKerberoastingRows() {
  const { requestingSam, serviceSams, encryptionType, windowStart } = kerberoastingPattern;
  const ws = WORKSTATIONS.find((w) => w.owner === requestingSam);
  return serviceSams.map((svcSam, i) =>
    baseRow({
      TimeGenerated: randomOffsetTimestamp(rng, windowStart, i * 45, i * 45 + 15),
      Computer: DOMAIN_CONTROLLERS[0].name,
      EventID: 4769,
      Activity: '4769 - A Kerberos service ticket was requested.',
      Account: `${AD_DOMAIN}\\${requestingSam}`,
      TargetUserName: requestingSam,
      LogonType: 3,
      IpAddress: ws.ip,
      WorkstationName: ws.name.split('.')[0].toUpperCase(),
      ServiceName: `Svc/${svcSam}`,
      TicketEncryptionType: encryptionType,
    }),
  );
}

function generateGoldenTicketRow() {
  const { sam, ticketLifetimeHours, encryptionType, at } = goldenTicketPattern;
  return [
    baseRow({
      TimeGenerated: at,
      Computer: DOMAIN_CONTROLLERS[1].name,
      EventID: 4768,
      Activity: '4768 - A Kerberos authentication ticket (TGT) was requested.',
      Account: `${AD_DOMAIN}\\${sam}`,
      TargetUserName: sam,
      LogonType: 3,
      IpAddress: '10.10.10.77',
      WorkstationName: 'WS-DECOM',
      ServiceName: 'krbtgt',
      TicketEncryptionType: encryptionType,
      TicketLifetimeHours: ticketLifetimeHours,
    }),
  ];
}

function generateLateralMovementRows() {
  const { compromisedSam, hops } = lateralMovementPattern;
  return hops
    .filter((h) => h.action === 'lateral-logon')
    .map((hop) =>
      baseRow({
        TimeGenerated: hop.at,
        Computer: hop.host,
        EventID: 4624,
        Activity: '4624 - An account was successfully logged on.',
        Account: `${AD_DOMAIN}\\${compromisedSam}`,
        TargetUserName: compromisedSam,
        LogonType: 3,
        IpAddress: WORKSTATIONS.find((w) => w.owner === compromisedSam).ip,
        WorkstationName: WORKSTATIONS.find((w) => w.owner === compromisedSam).name.split('.')[0].toUpperCase(),
      }),
    );
}

const rows = [
  ...generateNoise(),
  ...generatePasswordSprayRows(),
  ...generateBruteForceRows(),
  ...generateKerberoastingRows(),
  ...generateGoldenTicketRow(),
  ...generateLateralMovementRows(),
].sort((a, b) => new Date(a.TimeGenerated) - new Date(b.TimeGenerated));

const schema = {
  name: 'SecurityEvent',
  description:
    'A real Microsoft Sentinel / Log Analytics table populated by the Azure Monitor Agent forwarding Windows Security event log data from domain-joined machines — logons, logon failures, privilege use, and Kerberos ticket activity.',
  fields: [
    { name: 'TimeGenerated', type: 'datetime', description: 'When Log Analytics ingested the event.' },
    { name: 'Computer', type: 'string', description: 'The machine that generated the event (usually a DC for logon/Kerberos events).' },
    { name: 'EventID', type: 'int', description: 'Windows Security event ID — 4624 (logon success), 4625 (logon failure), 4672 (special privileges assigned), 4768 (Kerberos TGT requested), 4769 (Kerberos service ticket requested).' },
    { name: 'Activity', type: 'string', description: 'Human-readable "<EventID> - <description>" string, as shown in Sentinel\'s UI.' },
    { name: 'Account', type: 'string', description: 'The account in DOMAIN\\user format.' },
    { name: 'TargetUserName', type: 'string', description: 'The username being authenticated, without the domain prefix.' },
    { name: 'TargetDomainName', type: 'string', description: 'The AD domain of the target account.' },
    { name: 'LogonType', type: 'int', description: '2 = interactive, 3 = network, 10 = RemoteInteractive (RDP).' },
    { name: 'IpAddress', type: 'string', description: 'Source IP address of the logon or ticket request.' },
    { name: 'WorkstationName', type: 'string', description: 'Name of the workstation the logon was attempted from, if known.' },
    { name: 'ServiceName', type: 'string', description: 'For Kerberos events (4768/4769): the service principal (SPN) or "krbtgt" for TGT requests.' },
    { name: 'TicketEncryptionType', type: 'string', description: 'Kerberos ticket encryption — 0x12 = AES256 (normal), 0x17 = RC4-HMAC (weak; a Kerberoasting/downgrade indicator).' },
  ],
};

export default { schema, rows };
