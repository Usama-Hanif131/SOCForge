// AuditLogs — real Microsoft Sentinel table populated by Entra ID directory
// audit events: role assignments, group membership changes, application/
// service principal credential changes, user updates. TargetResources is
// really a dynamic array in the live table; flattened to one target per row
// here for readability, same simplification used for SigninLogs.
import { makeRng, randInt, pick, randomTimestampBetween } from '../prng.js';
import { USERS, NOW_ISO, RANGE_START_ISO } from '../entities.js';
import { privilegeEscalationPattern } from '../attackPatterns.js';

const rng = makeRng(0xa0d17);
const admins = USERS.filter((u) => ['s.patel', 'o.diallo', 'a.khan'].includes(u.sam));
const humanUsers = USERS.filter((u) => !u.isServiceAccount);

function baseRow(overrides) {
  const row = {
    TimeGenerated: '',
    OperationName: '',
    Category: 'UserManagement',
    Result: 'success',
    ActorUPN: '',
    TargetResourceName: '',
    TargetResourceType: 'User',
    ...overrides,
  };
  // Real AuditLogs.TargetResources is a dynamic (JSON array) column;
  // TargetResourceName/Type above are a flattened convenience for the
  // earlier lessons. This raw JSON string mirrors the real shape, for the
  // dynamic/JSON lesson that teaches parse_json()/mv-expand() against it.
  row.TargetResourcesJson = JSON.stringify([{ displayName: row.TargetResourceName, type: row.TargetResourceType }]);
  return row;
}

const noiseOps = [
  { op: 'Update user', category: 'UserManagement', targetType: 'User' },
  { op: 'Add member to group', category: 'GroupManagement', targetType: 'Group' },
  { op: 'Remove member from group', category: 'GroupManagement', targetType: 'Group' },
  { op: 'Reset password (self-service)', category: 'UserManagement', targetType: 'User' },
  { op: 'Update application', category: 'ApplicationManagement', targetType: 'Application' },
];

function generateNoise() {
  const rows = [];
  for (let i = 0; i < 90; i++) {
    const actor = pick(rng, admins);
    const target = pick(rng, humanUsers);
    const opDef = pick(rng, noiseOps);
    rows.push(
      baseRow({
        TimeGenerated: randomTimestampBetween(rng, RANGE_START_ISO, NOW_ISO),
        OperationName: opDef.op,
        Category: opDef.category,
        Result: 'success',
        ActorUPN: actor.upn,
        TargetResourceName: opDef.targetType === 'User' ? target.upn : opDef.targetType === 'Group' ? 'IT-Support-Team' : 'corp-intranet-app',
        TargetResourceType: opDef.targetType,
      }),
    );
  }
  return rows;
}

function generatePrivilegeEscalationRows() {
  const { actorSam, targetRole, servicePrincipalName, at, credentialAddedAt } = privilegeEscalationPattern;
  const actor = USERS.find((u) => u.sam === actorSam);
  return [
    baseRow({
      TimeGenerated: at,
      OperationName: 'Add member to role',
      Category: 'RoleManagement',
      Result: 'success',
      ActorUPN: actor.upn,
      TargetResourceName: targetRole,
      TargetResourceType: 'Role',
    }),
    baseRow({
      TimeGenerated: credentialAddedAt,
      OperationName: 'Add service principal credentials',
      Category: 'ApplicationManagement',
      Result: 'success',
      ActorUPN: actor.upn,
      TargetResourceName: servicePrincipalName,
      TargetResourceType: 'ServicePrincipal',
    }),
  ];
}

const rows = [...generateNoise(), ...generatePrivilegeEscalationRows()].sort(
  (a, b) => new Date(a.TimeGenerated) - new Date(b.TimeGenerated),
);

const schema = {
  name: 'AuditLogs',
  description:
    'A real Microsoft Sentinel table populated by Entra ID directory audit events — role assignments, group membership changes, and application/service principal credential changes. The kind of table you check after an identity compromise to see what the attacker did with it.',
  fields: [
    { name: 'TimeGenerated', type: 'datetime', description: 'When the audit event was logged.' },
    { name: 'OperationName', type: 'string', description: 'The directory operation performed, e.g. "Add member to role", "Add service principal credentials".' },
    { name: 'Category', type: 'string', description: 'RoleManagement, GroupManagement, UserManagement, or ApplicationManagement.' },
    { name: 'Result', type: 'string', description: 'success or failure.' },
    { name: 'ActorUPN', type: 'string', description: 'UPN of the account (or service principal) that performed the operation.' },
    { name: 'TargetResourceName', type: 'string', description: 'The user, group, role, or application the operation was performed on.' },
    { name: 'TargetResourceType', type: 'string', description: 'User, Group, Role, Application, or ServicePrincipal.' },
    { name: 'TargetResourcesJson', type: 'dynamic', description: 'The real (unflattened) form of TargetResourceName/TargetResourceType — a JSON array string, e.g. [{"displayName":"r.chen","type":"User"}]. Use parse_json()/mv-expand() on this column.' },
  ],
};

export default { schema, rows };
