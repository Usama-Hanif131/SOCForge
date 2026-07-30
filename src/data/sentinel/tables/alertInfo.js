// AlertInfo — real Microsoft Sentinel/Defender XDR table: one row per
// generated alert. AlertEvidence (separate table) holds the entities each
// alert is actually about, joined back here via AlertId.
import { passwordSprayPattern, phishingChainPattern, lateralMovementPattern, threatIntelHitPattern, kerberoastingPattern } from '../attackPatterns.js';

function baseRow(overrides) {
  return {
    AlertId: '',
    Timestamp: '',
    Title: '',
    Severity: 'Medium',
    Category: '',
    ServiceSource: 'MicrosoftDefenderForEndpoint',
    DetectionSource: 'EDR',
    ...overrides,
  };
}

const rows = [
  baseRow({
    AlertId: 'alert-1001',
    Timestamp: passwordSprayPattern.successAt,
    Title: 'Password spray attack against multiple accounts',
    Severity: 'High',
    Category: 'CredentialAccess',
    ServiceSource: 'MicrosoftEntraID',
    DetectionSource: 'IdentityProtection',
  }),
  baseRow({
    AlertId: 'alert-1002',
    Timestamp: phishingChainPattern.encodedCommandAt,
    Title: 'Suspicious PowerShell command line executed by Office application',
    Severity: 'High',
    Category: 'Execution',
    ServiceSource: 'MicrosoftDefenderForEndpoint',
    DetectionSource: 'EDR',
  }),
  baseRow({
    AlertId: 'alert-1003',
    Timestamp: lateralMovementPattern.hops[0].at,
    Title: 'LSASS memory dumped by uncommon process',
    Severity: 'High',
    Category: 'CredentialAccess',
    ServiceSource: 'MicrosoftDefenderForEndpoint',
    DetectionSource: 'EDR',
  }),
  baseRow({
    AlertId: 'alert-1004',
    Timestamp: lateralMovementPattern.hops[lateralMovementPattern.hops.length - 1].at,
    Title: 'Lateral movement path to domain controller detected',
    Severity: 'High',
    Category: 'LateralMovement',
    ServiceSource: 'MicrosoftDefenderForIdentity',
    DetectionSource: 'NetworkAnalytics',
  }),
  baseRow({
    AlertId: 'alert-1005',
    Timestamp: threatIntelHitPattern.contactedAt,
    Title: 'Communication with known malicious IP address',
    Severity: 'Medium',
    Category: 'CommandAndControl',
    ServiceSource: 'MicrosoftDefenderForEndpoint',
    DetectionSource: 'ThreatIntelligence',
  }),
  baseRow({
    AlertId: 'alert-1006',
    Timestamp: kerberoastingPattern.windowStart,
    Title: 'Multiple Kerberos service tickets requested with weak encryption',
    Severity: 'Medium',
    Category: 'CredentialAccess',
    ServiceSource: 'MicrosoftSentinel',
    DetectionSource: 'ScheduledAnalyticsRule',
  }),
].sort((a, b) => new Date(a.Timestamp) - new Date(b.Timestamp));

const schema = {
  name: 'AlertInfo',
  description:
    'A real Microsoft Sentinel/Defender XDR table with one row per generated alert — the starting point of most SOC triage, before you pivot into AlertEvidence or the raw telemetry tables for the full story.',
  fields: [
    { name: 'AlertId', type: 'string', description: 'Unique alert identifier, joins to AlertEvidence.AlertId.' },
    { name: 'Timestamp', type: 'datetime', description: 'When the alert was generated.' },
    { name: 'Title', type: 'string', description: 'Human-readable alert title.' },
    { name: 'Severity', type: 'string', description: 'Informational, Low, Medium, or High.' },
    { name: 'Category', type: 'string', description: 'MITRE-ish category — CredentialAccess, LateralMovement, Execution, CommandAndControl.' },
    { name: 'ServiceSource', type: 'string', description: 'Which Defender/Sentinel component generated the alert.' },
    { name: 'DetectionSource', type: 'string', description: 'EDR, IdentityProtection, NetworkAnalytics, ThreatIntelligence, or ScheduledAnalyticsRule.' },
  ],
};

export default { schema, rows };
