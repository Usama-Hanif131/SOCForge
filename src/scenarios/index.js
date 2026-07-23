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

const LOG_DATA = {
  'password-spray': { windows_security: passwordSprayLogs },
  kerberoasting: { windows_security: kerberoastingWinLogs, sentinel: kerberoastingSentinelLogs },
  'golden-ticket': { windows_security: goldenTicketWinLogs, sentinel: goldenTicketSentinelLogs },
};

export const SCENARIOS = [passwordSpray, kerberoasting, goldenTicket];

export function getScenario(id) {
  return SCENARIOS.find((s) => s.id === id);
}

export function getLogs(id, source) {
  return LOG_DATA[id]?.[source] ?? [];
}

export function getAllLogsForScenario(id) {
  return LOG_DATA[id] ?? {};
}
