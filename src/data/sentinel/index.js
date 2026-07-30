// Centralized registry for the mock Sentinel/Defender XDR data layer.
//
// Every real table name below is genuine (SecurityEvent, SigninLogs,
// DeviceProcessEvents, EmailUrlInfo, ThreatIntelIndicators, ...) — these are
// tables that actually exist in Microsoft Sentinel Log Analytics workspaces
// and Microsoft Defender XDR Advanced Hunting. Each maps to a {schema, rows}
// object generated deterministically in ./tables/*.js. This is what lets an
// exercise or Playground query resolve "EmailUrlInfo | where ..." to real,
// rich, internally-consistent data instead of one hardcoded per-exercise
// array — see lib/queryEngine.js's runQueryAgainstTables for how the table
// name in a query text gets resolved against this registry.
import SecurityEvent from './tables/securityEvent.js';
import SigninLogs from './tables/signinLogs.js';
import AuditLogs from './tables/auditLogs.js';
import DeviceProcessEvents from './tables/deviceProcessEvents.js';
import DeviceNetworkEvents from './tables/deviceNetworkEvents.js';
import DeviceLogonEvents from './tables/deviceLogonEvents.js';
import DeviceFileEvents from './tables/deviceFileEvents.js';
import DeviceRegistryEvents from './tables/deviceRegistryEvents.js';
import DeviceImageLoadEvents from './tables/deviceImageLoadEvents.js';
import EmailEvents from './tables/emailEvents.js';
import EmailUrlInfo from './tables/emailUrlInfo.js';
import EmailAttachmentInfo from './tables/emailAttachmentInfo.js';
import IdentityLogonEvents from './tables/identityLogonEvents.js';
import IdentityQueryEvents from './tables/identityQueryEvents.js';
import AlertInfo from './tables/alertInfo.js';
import AlertEvidence from './tables/alertEvidence.js';
import ThreatIntelIndicators from './tables/threatIntelIndicators.js';

export const SENTINEL_TABLES = {
  SecurityEvent,
  SigninLogs,
  AuditLogs,
  DeviceProcessEvents,
  DeviceNetworkEvents,
  DeviceLogonEvents,
  DeviceFileEvents,
  DeviceRegistryEvents,
  DeviceImageLoadEvents,
  EmailEvents,
  EmailUrlInfo,
  EmailAttachmentInfo,
  IdentityLogonEvents,
  IdentityQueryEvents,
  AlertInfo,
  AlertEvidence,
  ThreatIntelIndicators,
};

export function listTableNames() {
  return Object.keys(SENTINEL_TABLES);
}

// Case-insensitive lookup — a user typing "securityevent" or "SECURITYEVENT"
// should resolve exactly like "SecurityEvent" does in real KQL (table names
// are case-sensitive in real Kusto, but being lenient here keeps the
// simulator's honest-degradation philosophy: don't punish a harmless typo
// that a real analyst's IDE/autocomplete would have fixed anyway).
export function getTable(name) {
  if (!name) return null;
  const key = Object.keys(SENTINEL_TABLES).find((k) => k.toLowerCase() === String(name).toLowerCase());
  return key ? SENTINEL_TABLES[key] : null;
}
