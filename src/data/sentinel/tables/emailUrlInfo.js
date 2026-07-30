// EmailUrlInfo — real Microsoft Defender for Office 365 Advanced Hunting
// table listing every URL found inside an email, one row per URL, joined
// back to EmailEvents via NetworkMessageId.
import { makeRng, randInt, pick, randomTimestampBetween, randomOffsetTimestamp } from '../prng.js';
import { USERS, LEGIT_DOMAINS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { bulkPhishingCampaignPattern } from '../attackPatterns.js';

const rng = makeRng(0x0121101);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    Timestamp: '',
    NetworkMessageId: '',
    Url: '',
    UrlDomain: '',
    RecipientEmailAddress: '',
    ...overrides,
  };
}

let msgCounter = 1;
function nextMessageId() {
  return `msg-url-${String(msgCounter++).padStart(6, '0')}`;
}

function generateNoise() {
  const rows = [];
  for (let i = 0; i < 60; i++) {
    const user = pick(rng, humanUsers);
    const domain = pick(rng, LEGIT_DOMAINS);
    rows.push(
      baseRow({
        Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        NetworkMessageId: nextMessageId(),
        Url: `https://${domain}/notifications/view`,
        UrlDomain: domain,
        RecipientEmailAddress: user.upn,
      }),
    );
  }
  return rows;
}

function generateBulkPhishingRows() {
  const { maliciousDomain, recipientSams, networkMessageIds, windowStart } = bulkPhishingCampaignPattern;
  return recipientSams.map((sam, i) => {
    const recipient = humanUsers.find((u) => u.sam === sam);
    return baseRow({
      Timestamp: randomOffsetTimestamp(rng, windowStart, i * 20, i * 20 + 10),
      NetworkMessageId: networkMessageIds[i],
      Url: `https://${maliciousDomain}/verify-account?user=${sam}`,
      UrlDomain: maliciousDomain,
      RecipientEmailAddress: recipient.upn,
    });
  });
}

const rows = [...generateNoise(), ...generateBulkPhishingRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'EmailUrlInfo',
  description:
    'A real Microsoft Defender for Office 365 Advanced Hunting table listing every URL found inside an email, one row per URL — join it back to EmailEvents on NetworkMessageId to see which message a suspicious link came from.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the containing email was processed.' },
    { name: 'NetworkMessageId', type: 'string', description: 'Joins back to EmailEvents.NetworkMessageId.' },
    { name: 'Url', type: 'string', description: 'The full URL found in the message.' },
    { name: 'UrlDomain', type: 'string', description: 'Just the domain portion of the URL — the field most phishing detections filter or group on.' },
    { name: 'RecipientEmailAddress', type: 'string', description: 'The recipient of the email containing this URL.' },
  ],
};

export default { schema, rows };
