// Scenario registry.
// Each scenario is fully data-driven: adding a new scenario means adding a new
// folder here + one line below. No engine/component code needs to change.

import passwordSpray from './password-spray/scenario.json';
import passwordSprayLogs from './password-spray/logs/windows_security.json';

import kerberoasting from './kerberoasting/scenario.json';
import kerberoastingWinLogs from './kerberoasting/logs/windows_security.json';
import kerberoastingSentinelLogs from './kerberoasting/logs/sentinel.json';

import goldenTicket from './golden-ticket/scenario.json';
import goldenTicketWinLogs from './golden-ticket/logs/windows_security.json';
import goldenTicketSentinelLogs from './golden-ticket/logs/sentinel.json';

import adBruteForce from './ad-brute-force/scenario.json';
import adBruteForceLogs from './ad-brute-force/logs/windows_security.json';

import phishingMaliciousLink from './phishing-malicious-link/scenario.json';
import phishingMaliciousLinkLogs from './phishing-malicious-link/logs/email_gateway.json';

import phishingMaliciousAttachment from './phishing-malicious-attachment/scenario.json';
import phishingAttachmentSentinelLogs from './phishing-malicious-attachment/logs/sentinel.json';
import phishingAttachmentSplunkLogs from './phishing-malicious-attachment/logs/splunk.json';
import phishingAttachmentSolarwindsLogs from './phishing-malicious-attachment/logs/solarwinds.json';

const LOG_DATA = {
  'password-spray': { windows_security: passwordSprayLogs },
  kerberoasting: { windows_security: kerberoastingWinLogs, sentinel: kerberoastingSentinelLogs },
  'golden-ticket': { windows_security: goldenTicketWinLogs, sentinel: goldenTicketSentinelLogs },
  'ad-brute-force': { windows_security: adBruteForceLogs },
  'phishing-malicious-link': { email_gateway: phishingMaliciousLinkLogs },
  'phishing-malicious-attachment': {
    sentinel: phishingAttachmentSentinelLogs,
    splunk: phishingAttachmentSplunkLogs,
    solarwinds: phishingAttachmentSolarwindsLogs,
  },
};

export const SCENARIOS = [
  passwordSpray,
  kerberoasting,
  goldenTicket,
  adBruteForce,
  phishingMaliciousLink,
  phishingMaliciousAttachment,
];

export function getScenario(id) {
  return SCENARIOS.find((s) => s.id === id);
}

export function getLogs(id, source) {
  return LOG_DATA[id]?.[source] ?? [];
}

export function getAllLogsForScenario(id) {
  return LOG_DATA[id] ?? {};
}
