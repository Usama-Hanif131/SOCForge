// SigninLogs — real Microsoft Sentinel table populated by Entra ID (Azure AD)
// sign-in diagnostic logs, the cloud-side equivalent of SecurityEvent's
// on-prem Windows logons. Real SigninLogs nests location data under a
// dynamic column (LocationDetails); it's flattened to City/CountryOrRegion
// here for readability, same simplification the original lesson made.
import { makeRng, randInt, pick, randomTimestampBetween, randomOffsetTimestamp } from '../prng.js';
import { USERS, LEGIT_APPS, BENIGN_REMOTE_IPS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { passwordSprayPattern, impossibleTravelPattern } from '../attackPatterns.js';

const rng = makeRng(0x519170);
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  return {
    TimeGenerated: '',
    UserPrincipalName: '',
    AppDisplayName: pick(rng, LEGIT_APPS),
    IPAddress: '',
    ResultType: 0,
    ResultDescription: 'Success',
    City: '',
    CountryOrRegion: '',
    ConditionalAccessStatus: 'success',
    ...overrides,
  };
}

function generateNoise() {
  const rows = [];

  // Benign successful sign-ins from each user's home location/IP. Bound:
  // every benign IP here belongs to exactly one user (their homeIp), so no
  // source IP ever accumulates more than one distinct account — the spray
  // pattern's 8-distinct-accounts-from-one-IP signal stays unambiguous.
  for (const user of humanUsers) {
    const count = randInt(rng, 10, 20);
    for (let i = 0; i < count; i++) {
      rows.push(
        baseRow({
          TimeGenerated: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
          UserPrincipalName: user.upn,
          IPAddress: user.homeIp,
          ResultType: 0,
          ResultDescription: 'Success',
          City: user.homeCity,
          CountryOrRegion: user.homeCountry,
          ConditionalAccessStatus: 'success',
        }),
      );
    }
  }

  // Benign occasional remote/VPN sign-ins from a small pool of known
  // benign external IPs (home ISP / travel) — never more than 2 distinct
  // users per benign IP, still well under the spray threshold.
  for (let i = 0; i < 25; i++) {
    const user = pick(rng, humanUsers);
    const remote = pick(rng, BENIGN_REMOTE_IPS);
    rows.push(
      baseRow({
        TimeGenerated: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        UserPrincipalName: user.upn,
        IPAddress: remote.ip,
        ResultType: 0,
        ResultDescription: 'Success',
        City: remote.city,
        CountryOrRegion: remote.country,
        ConditionalAccessStatus: 'success',
      }),
    );
  }

  // Benign occasional typo'd failed sign-ins, at most 1-2 per user, always
  // from that user's own home IP — never the spray attacker IP.
  for (const user of humanUsers) {
    const failures = randInt(rng, 0, 2);
    for (let i = 0; i < failures; i++) {
      rows.push(
        baseRow({
          TimeGenerated: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
          UserPrincipalName: user.upn,
          IPAddress: user.homeIp,
          ResultType: 50126,
          ResultDescription: 'Invalid username or password',
          City: user.homeCity,
          CountryOrRegion: user.homeCountry,
          ConditionalAccessStatus: 'notApplied',
        }),
      );
    }
  }

  return rows;
}

function generatePasswordSprayRows() {
  const { attackerIp, targetSams, compromisedSam, windowStart, successAt } = passwordSprayPattern;
  const rows = targetSams.map((sam, i) => {
    const user = humanUsers.find((u) => u.sam === sam);
    return baseRow({
      TimeGenerated: randomOffsetTimestamp(rng, windowStart, i * 12, i * 12 + 8),
      UserPrincipalName: user.upn,
      IPAddress: attackerIp.ip,
      ResultType: 50126,
      ResultDescription: 'Invalid username or password',
      City: attackerIp.city,
      CountryOrRegion: attackerIp.country,
      ConditionalAccessStatus: 'notApplied',
    });
  });
  const compromisedUser = humanUsers.find((u) => u.sam === compromisedSam);
  rows.push(
    baseRow({
      TimeGenerated: successAt,
      UserPrincipalName: compromisedUser.upn,
      IPAddress: attackerIp.ip,
      ResultType: 0,
      ResultDescription: 'Success',
      City: attackerIp.city,
      CountryOrRegion: attackerIp.country,
      ConditionalAccessStatus: 'success',
    }),
  );
  return rows;
}

function generateImpossibleTravelRows() {
  const { sam, firstIp, firstCity, firstCountry, firstAt, secondIp, secondCity, secondCountry, secondAt } = impossibleTravelPattern;
  const user = humanUsers.find((u) => u.sam === sam);
  return [
    baseRow({
      TimeGenerated: firstAt,
      UserPrincipalName: user.upn,
      IPAddress: firstIp,
      ResultType: 0,
      ResultDescription: 'Success',
      City: firstCity,
      CountryOrRegion: firstCountry,
      ConditionalAccessStatus: 'success',
    }),
    baseRow({
      TimeGenerated: secondAt,
      UserPrincipalName: user.upn,
      IPAddress: secondIp,
      ResultType: 0,
      ResultDescription: 'Success',
      City: secondCity,
      CountryOrRegion: secondCountry,
      ConditionalAccessStatus: 'success',
    }),
  ];
}

const rows = [...generateNoise(), ...generatePasswordSprayRows(), ...generateImpossibleTravelRows()].sort(
  (a, b) => new Date(a.TimeGenerated) - new Date(b.TimeGenerated),
);

const schema = {
  name: 'SigninLogs',
  description:
    'A real Microsoft Sentinel table populated by Entra ID (Azure AD) sign-in diagnostic logs — the cloud-side equivalent of SecurityEvent\'s on-prem Windows logons.',
  fields: [
    { name: 'TimeGenerated', type: 'datetime', description: 'When the sign-in event was logged.' },
    { name: 'UserPrincipalName', type: 'string', description: 'The user\'s full UPN, e.g. r.chen@corp.onmicrosoft.com.' },
    { name: 'AppDisplayName', type: 'string', description: 'The application the user signed into.' },
    { name: 'IPAddress', type: 'string', description: 'Source IP of the sign-in attempt.' },
    { name: 'ResultType', type: 'int', description: 'Real Entra ID sign-in result code. 0 = success. Non-zero = a specific failure reason — 50126 is "invalid username or password".' },
    { name: 'ResultDescription', type: 'string', description: 'Human-readable text for the ResultType code.' },
    { name: 'City', type: 'string', description: 'Approximate geolocation of the source IP.' },
    { name: 'CountryOrRegion', type: 'string', description: 'ISO country/region code for the source IP.' },
    { name: 'ConditionalAccessStatus', type: 'string', description: 'success, failure, or notApplied — whether a Conditional Access policy evaluated this sign-in.' },
  ],
};

export default { schema, rows };
