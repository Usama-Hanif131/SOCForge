// AlertEvidence — real Microsoft Sentinel/Defender XDR table: one row per
// entity (process, file, IP, user, URL, device) implicated in an alert.
// Joins back to AlertInfo via AlertId.
import { passwordSprayPattern, phishingChainPattern, lateralMovementPattern, threatIntelHitPattern, kerberoastingPattern } from '../attackPatterns.js';

function baseRow(overrides) {
  return {
    AlertId: '',
    Timestamp: '',
    EntityType: 'Ip',
    EvidenceRole: 'Related',
    AccountName: '',
    DeviceName: '',
    FileName: '',
    SHA256: '',
    RemoteIP: '',
    Url: '',
    ...overrides,
  };
}

const rows = [
  baseRow({
    AlertId: 'alert-1001',
    Timestamp: passwordSprayPattern.successAt,
    EntityType: 'Ip',
    EvidenceRole: 'AttackerSource',
    RemoteIP: passwordSprayPattern.attackerIp.ip,
  }),
  baseRow({
    AlertId: 'alert-1001',
    Timestamp: passwordSprayPattern.successAt,
    EntityType: 'User',
    EvidenceRole: 'Impacted',
    AccountName: passwordSprayPattern.compromisedSam,
  }),
  baseRow({
    AlertId: 'alert-1002',
    Timestamp: phishingChainPattern.encodedCommandAt,
    EntityType: 'Process',
    EvidenceRole: 'Impacted',
    AccountName: phishingChainPattern.recipientSam,
    DeviceName: phishingChainPattern.host,
    FileName: 'powershell.exe',
  }),
  baseRow({
    AlertId: 'alert-1002',
    Timestamp: phishingChainPattern.deliveredAt,
    EntityType: 'File',
    EvidenceRole: 'Related',
    FileName: phishingChainPattern.attachmentName,
    SHA256: phishingChainPattern.attachmentHash,
  }),
  baseRow({
    AlertId: 'alert-1003',
    Timestamp: lateralMovementPattern.hops[0].at,
    EntityType: 'Process',
    EvidenceRole: 'Impacted',
    AccountName: lateralMovementPattern.compromisedSam,
    DeviceName: lateralMovementPattern.originHost,
    FileName: 'procdump64.exe',
    SHA256: lateralMovementPattern.credDumperHash,
  }),
  baseRow({
    AlertId: 'alert-1004',
    Timestamp: lateralMovementPattern.hops[lateralMovementPattern.hops.length - 1].at,
    EntityType: 'User',
    EvidenceRole: 'AttackerControlled',
    AccountName: lateralMovementPattern.compromisedSam,
    DeviceName: lateralMovementPattern.hops[lateralMovementPattern.hops.length - 1].host,
  }),
  baseRow({
    AlertId: 'alert-1005',
    Timestamp: threatIntelHitPattern.contactedAt,
    EntityType: 'Ip',
    EvidenceRole: 'AttackerSource',
    RemoteIP: threatIntelHitPattern.ip,
    DeviceName: threatIntelHitPattern.host,
    AccountName: threatIntelHitPattern.victimSam,
  }),
  baseRow({
    AlertId: 'alert-1006',
    Timestamp: kerberoastingPattern.windowStart,
    EntityType: 'User',
    EvidenceRole: 'AttackerControlled',
    AccountName: kerberoastingPattern.requestingSam,
  }),
].sort((a, b) => new Date(a.Timestamp) - new Date(b.Timestamp));

const schema = {
  name: 'AlertEvidence',
  description:
    'A real Microsoft Sentinel/Defender XDR table with one row per entity (process, file, IP, user, URL, device) implicated in an alert — join it to AlertInfo on AlertId to answer "what exactly was this alert about?"',
  fields: [
    { name: 'AlertId', type: 'string', description: 'Joins back to AlertInfo.AlertId.' },
    { name: 'Timestamp', type: 'datetime', description: 'When this evidence was recorded.' },
    { name: 'EntityType', type: 'string', description: 'Process, File, Ip, User, Url, or Device.' },
    { name: 'EvidenceRole', type: 'string', description: 'AttackerSource, AttackerControlled, Impacted, or Related.' },
    { name: 'AccountName', type: 'string', description: 'Populated when EntityType is User.' },
    { name: 'DeviceName', type: 'string', description: 'Populated when the evidence involves a specific device.' },
    { name: 'FileName', type: 'string', description: 'Populated when EntityType is Process or File.' },
    { name: 'SHA256', type: 'string', description: 'Populated when EntityType is Process or File.' },
    { name: 'RemoteIP', type: 'string', description: 'Populated when EntityType is Ip.' },
    { name: 'Url', type: 'string', description: 'Populated when EntityType is Url.' },
  ],
};

export default { schema, rows };
