// EmailEvents — real Microsoft Defender for Office 365 Advanced Hunting
// table recording every email that flows through the tenant's mail path.
import { makeRng, randInt, pick, randomTimestampBetween, randomOffsetTimestamp } from '../prng.js';
import { USERS, TENANT_DOMAIN, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { phishingChainPattern, bulkPhishingCampaignPattern } from '../attackPatterns.js';

const rng = makeRng(0xe3a11);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

const externalBenignSenders = [
  'notifications@github.com',
  'no-reply@salesforce.com',
  'billing@zoom.us',
  'updates@slack.com',
];

function baseRow(overrides) {
  return {
    Timestamp: '',
    NetworkMessageId: '',
    SenderFromAddress: '',
    RecipientEmailAddress: '',
    Subject: '',
    DeliveryAction: 'Delivered',
    DeliveryLocation: 'Inbox',
    ThreatTypes: '',
    AttachmentCount: 0,
    UrlCount: 0,
    ...overrides,
  };
}

let msgCounter = 1;
function nextMessageId() {
  return `msg-${String(msgCounter++).padStart(6, '0')}`;
}

function generateNoise() {
  const rows = [];
  for (const user of humanUsers) {
    const count = randInt(rng, 6, 12);
    for (let i = 0; i < count; i++) {
      rows.push(
        baseRow({
          Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
          NetworkMessageId: nextMessageId(),
          SenderFromAddress: pick(rng, externalBenignSenders),
          RecipientEmailAddress: user.upn,
          Subject: pick(rng, ['Your weekly summary', 'Invoice receipt', 'Meeting reminder', 'New comment on your PR']),
          DeliveryAction: 'Delivered',
          DeliveryLocation: 'Inbox',
          ThreatTypes: '',
          AttachmentCount: 0,
          UrlCount: randInt(rng, 0, 2),
        }),
      );
    }
  }
  // A handful of internal emails between employees.
  for (let i = 0; i < 25; i++) {
    const sender = pick(rng, humanUsers);
    const recipient = pick(rng, humanUsers.filter((u) => u.sam !== sender.sam));
    rows.push(
      baseRow({
        Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        NetworkMessageId: nextMessageId(),
        SenderFromAddress: sender.upn,
        RecipientEmailAddress: recipient.upn,
        Subject: pick(rng, ['Q3 planning doc', 'Re: budget review', 'Team lunch?', 'Sprint retro notes']),
        DeliveryAction: 'Delivered',
        DeliveryLocation: 'Inbox',
        ThreatTypes: '',
        AttachmentCount: 0,
        UrlCount: 0,
      }),
    );
  }
  return rows;
}

function generatePhishingChainRows() {
  const { recipientSam, senderAddress, subject, deliveredAt, networkMessageId } = phishingChainPattern;
  const recipient = humanUsers.find((u) => u.sam === recipientSam);
  return [
    baseRow({
      Timestamp: deliveredAt,
      NetworkMessageId: networkMessageId,
      SenderFromAddress: senderAddress,
      RecipientEmailAddress: recipient.upn,
      Subject: subject,
      DeliveryAction: 'Delivered',
      DeliveryLocation: 'Inbox',
      ThreatTypes: '',
      AttachmentCount: 1,
      UrlCount: 0,
    }),
  ];
}

function generateBulkPhishingRows() {
  const { senderAddress, subject, recipientSams, networkMessageIds, windowStart } = bulkPhishingCampaignPattern;
  return recipientSams.map((sam, i) => {
    const recipient = humanUsers.find((u) => u.sam === sam);
    return baseRow({
      Timestamp: randomOffsetTimestamp(rng, windowStart, i * 20, i * 20 + 10),
      NetworkMessageId: networkMessageIds[i],
      SenderFromAddress: senderAddress,
      RecipientEmailAddress: recipient.upn,
      Subject: subject,
      DeliveryAction: 'Delivered',
      DeliveryLocation: 'Inbox',
      ThreatTypes: '',
      AttachmentCount: 0,
      UrlCount: 1,
    });
  });
}

const rows = [...generateNoise(), ...generatePhishingChainRows(), ...generateBulkPhishingRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'EmailEvents',
  description:
    'A real Microsoft Defender for Office 365 Advanced Hunting table recording every email that flows through the tenant\'s mail path — the entry point for any phishing or business-email-compromise investigation.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the email was processed.' },
    { name: 'NetworkMessageId', type: 'string', description: 'Unique identifier for the message, used to join against EmailUrlInfo/EmailAttachmentInfo.' },
    { name: 'SenderFromAddress', type: 'string', description: 'The From: address as it appears to the recipient.' },
    { name: 'RecipientEmailAddress', type: 'string', description: 'The recipient\'s email address.' },
    { name: 'Subject', type: 'string', description: 'Email subject line.' },
    { name: 'DeliveryAction', type: 'string', description: 'Delivered, Blocked, Junked, or Replaced.' },
    { name: 'DeliveryLocation', type: 'string', description: 'Inbox, JunkFolder, Quarantine, or DeletedFolder.' },
    { name: 'ThreatTypes', type: 'string', description: 'Malware, Phish, or Spam if detected by that time; blank if nothing was flagged yet.' },
    { name: 'AttachmentCount', type: 'int', description: 'Number of attachments on the message.' },
    { name: 'UrlCount', type: 'int', description: 'Number of URLs found in the message body.' },
  ],
};

export default { schema, rows };
