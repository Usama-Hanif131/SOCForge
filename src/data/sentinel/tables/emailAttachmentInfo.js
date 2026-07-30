// EmailAttachmentInfo — real Microsoft Defender for Office 365 Advanced
// Hunting table listing every attachment found on an email, one row per
// attachment, joined back to EmailEvents via NetworkMessageId.
import { makeRng, randInt, pick, randomTimestampBetween } from '../prng.js';
import { USERS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { phishingChainPattern } from '../attackPatterns.js';

const rng = makeRng(0xa77ac4);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    Timestamp: '',
    NetworkMessageId: '',
    FileName: '',
    FileType: 'pdf',
    SHA256: '',
    RecipientEmailAddress: '',
    ...overrides,
  };
}

function fakeSha256(rng2) {
  const chars = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 64; i++) out += chars[Math.floor(rng2() * 16)];
  return out;
}

let msgCounter = 1;
function nextMessageId() {
  return `msg-att-${String(msgCounter++).padStart(6, '0')}`;
}

const benignAttachments = [
  { name: 'invoice_receipt.pdf', type: 'pdf' },
  { name: 'expense_report.xlsx', type: 'xlsx' },
  { name: 'signed_contract.pdf', type: 'pdf' },
];

function generateNoise() {
  const rows = [];
  for (let i = 0; i < 25; i++) {
    const user = pick(rng, humanUsers);
    const att = pick(rng, benignAttachments);
    rows.push(
      baseRow({
        Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        NetworkMessageId: nextMessageId(),
        FileName: att.name,
        FileType: att.type,
        SHA256: fakeSha256(rng),
        RecipientEmailAddress: user.upn,
      }),
    );
  }
  return rows;
}

function generatePhishingChainRows() {
  const { recipientSam, attachmentName, attachmentHash, deliveredAt, networkMessageId } = phishingChainPattern;
  const recipient = humanUsers.find((u) => u.sam === recipientSam);
  return [
    baseRow({
      Timestamp: deliveredAt,
      NetworkMessageId: networkMessageId,
      FileName: attachmentName,
      FileType: 'doc',
      SHA256: attachmentHash,
      RecipientEmailAddress: recipient.upn,
    }),
  ];
}

const rows = [...generateNoise(), ...generatePhishingChainRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'EmailAttachmentInfo',
  description:
    'A real Microsoft Defender for Office 365 Advanced Hunting table listing every attachment found on an email, one row per attachment — join it back to EmailEvents on NetworkMessageId, or pivot the SHA256 hash into DeviceProcessEvents/DeviceFileEvents to see if it ran.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the containing email was processed.' },
    { name: 'NetworkMessageId', type: 'string', description: 'Joins back to EmailEvents.NetworkMessageId.' },
    { name: 'FileName', type: 'string', description: 'Name of the attached file.' },
    { name: 'FileType', type: 'string', description: 'File extension/type.' },
    { name: 'SHA256', type: 'string', description: 'Hash of the attachment — the key field for pivoting into endpoint telemetry.' },
    { name: 'RecipientEmailAddress', type: 'string', description: 'The recipient of the email containing this attachment.' },
  ],
};

export default { schema, rows };
