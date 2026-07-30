// ThreatIntelIndicators — real Microsoft Sentinel table populated by threat
// intelligence feeds (TAXII feeds, Microsoft Threat Intelligence, or manual
// upload) — a catalog of known-bad IPs/domains/file hashes to join your
// telemetry against, rather than something to filter on its own.
import { MALICIOUS_IPS, MALICIOUS_DOMAINS, MALWARE_HASHES } from '../entities.js';

function baseRow(overrides) {
  return {
    TimeGenerated: '2026-07-15T00:00:00Z',
    IndicatorType: 'ip',
    IndicatorValue: '',
    ThreatType: 'C2',
    Description: '',
    ConfidenceScore: 75,
    Source: 'MSTI',
    ...overrides,
  };
}

function generateRows() {
  const rows = [];

  MALICIOUS_IPS.forEach((entry, i) => {
    rows.push(
      baseRow({
        TimeGenerated: `2026-07-${String(10 + i).padStart(2, '0')}T00:00:00Z`,
        IndicatorType: 'ip',
        IndicatorValue: entry.ip,
        ThreatType: i % 2 === 0 ? 'C2' : 'Botnet',
        Description: `Known command-and-control infrastructure, first observed contacting corporate endpoints from ${entry.country}.`,
        ConfidenceScore: 70 + i * 3,
        Source: 'MSTI',
      }),
    );
  });

  MALICIOUS_DOMAINS.forEach((domain, i) => {
    rows.push(
      baseRow({
        TimeGenerated: `2026-07-${String(11 + i).padStart(2, '0')}T00:00:00Z`,
        IndicatorType: 'domain',
        IndicatorValue: domain,
        ThreatType: 'Phishing',
        Description: `Typosquat/lookalike domain used in credential-phishing campaigns.`,
        ConfidenceScore: 80 + i,
        Source: i % 2 === 0 ? 'MSTI' : 'ThirdPartyFeed',
      }),
    );
  });

  Object.entries(MALWARE_HASHES).forEach(([name, hash], i) => {
    rows.push(
      baseRow({
        TimeGenerated: `2026-07-${String(12 + i).padStart(2, '0')}T00:00:00Z`,
        IndicatorType: 'filehash',
        IndicatorValue: hash,
        ThreatType: 'Malware',
        Description: `Known malicious file hash associated with the "${name}" family.`,
        ConfidenceScore: 90,
        Source: 'MSTI',
      }),
    );
  });

  return rows;
}

const rows = generateRows();

const schema = {
  name: 'ThreatIntelIndicators',
  description:
    'A real Microsoft Sentinel table populated by threat intelligence feeds — known-bad IPs, domains, and file hashes. Rarely queried alone; almost always joined against DeviceNetworkEvents, EmailUrlInfo, or *FileEvents to answer "did anything in my environment touch a known-bad indicator?"',
  fields: [
    { name: 'TimeGenerated', type: 'datetime', description: 'When the indicator was ingested.' },
    { name: 'IndicatorType', type: 'string', description: 'ip, domain, or filehash.' },
    { name: 'IndicatorValue', type: 'string', description: 'The actual IP/domain/hash value — the field you join other tables against.' },
    { name: 'ThreatType', type: 'string', description: 'C2, Botnet, Phishing, or Malware.' },
    { name: 'Description', type: 'string', description: 'Human-readable context for the indicator.' },
    { name: 'ConfidenceScore', type: 'int', description: '0-100 confidence the indicator is genuinely malicious.' },
    { name: 'Source', type: 'string', description: 'MSTI (Microsoft Threat Intelligence) or ThirdPartyFeed.' },
  ],
};

export default { schema, rows };
