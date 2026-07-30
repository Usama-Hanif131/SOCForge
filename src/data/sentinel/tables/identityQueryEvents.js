// IdentityQueryEvents — real Microsoft Defender for Identity Advanced
// Hunting table recording directory queries (LDAP/SAMR) made against the
// domain — the table that catches reconnaissance: an account enumerating
// privileged group membership before a lateral-movement attempt.
import { makeRng, randInt, pick, offsetTimestamp, randomTimestampBetween } from '../prng.js';
import { USERS, WORKSTATIONS, DOMAIN_CONTROLLERS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { reconPattern } from '../attackPatterns.js';

const rng = makeRng(0x9be79e5);
const itUsers = USERS.filter((u) => ['s.patel', 'o.diallo', 'a.khan'].includes(u.sam));

function baseRow(overrides) {
  return {
    Timestamp: '',
    QueryType: 'LDAP',
    Query: '',
    AccountUpn: '',
    DeviceName: '',
    IPAddress: '',
    ...overrides,
  };
}

const benignQueries = [
  { queryType: 'LDAP', query: '(&(objectClass=user)(sAMAccountName=*))' },
  { queryType: 'LDAP', query: '(&(objectClass=group)(cn=IT-Support-Team))' },
  { queryType: 'SAMR', query: 'EnumDomainUsers' },
];

function generateNoise() {
  const rows = [];
  for (let i = 0; i < 25; i++) {
    const user = pick(rng, itUsers);
    const ws = WORKSTATIONS.find((w) => w.owner === user.sam);
    const q = pick(rng, benignQueries);
    rows.push(
      baseRow({
        Timestamp: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        QueryType: q.queryType,
        Query: q.query,
        AccountUpn: user.upn,
        DeviceName: DOMAIN_CONTROLLERS[0].name,
        IPAddress: ws.ip,
      }),
    );
  }
  return rows;
}

function generateReconRows() {
  const { sam, queries, windowStart } = reconPattern;
  const user = USERS.find((u) => u.sam === sam);
  const ws = WORKSTATIONS.find((w) => w.owner === sam);
  return queries.map((q, i) =>
    baseRow({
      Timestamp: offsetTimestamp(windowStart, i * 30),
      QueryType: q.queryType,
      Query: q.query,
      AccountUpn: user.upn,
      DeviceName: DOMAIN_CONTROLLERS[0].name,
      IPAddress: ws.ip,
    }),
  );
}

const rows = [...generateNoise(), ...generateReconRows()].sort(
  (a, b) => new Date(a.Timestamp) - new Date(b.Timestamp),
);

const schema = {
  name: 'IdentityQueryEvents',
  description:
    'A real Microsoft Defender for Identity Advanced Hunting table recording LDAP/SAMR directory queries made against the domain — the table that catches reconnaissance, like an account enumerating "Domain Admins" membership right before it starts moving laterally.',
  fields: [
    { name: 'Timestamp', type: 'datetime', description: 'When the query was observed.' },
    { name: 'QueryType', type: 'string', description: 'LDAP or SAMR.' },
    { name: 'Query', type: 'string', description: 'The query filter/operation issued, e.g. an LDAP filter or SAMR enumeration call.' },
    { name: 'AccountUpn', type: 'string', description: 'The account that issued the query.' },
    { name: 'DeviceName', type: 'string', description: 'The domain controller the query was sent to.' },
    { name: 'IPAddress', type: 'string', description: 'Source IP the query originated from.' },
  ],
};

export default { schema, rows };
