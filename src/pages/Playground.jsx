import { useState } from 'react';
import { runQuery } from '../lib/queryEngine.js';
import QueryEditor from '../components/QueryEditor.jsx';
import ResultsPanel from '../components/ResultsPanel.jsx';

// A small standalone sample dataset for free practice, independent of any scenario.
const SAMPLE_LOGS = [
  { timestamp: '2026-07-21T10:00:00Z', event_id: 4624, source_host: 'WS-05', target_user: 'a.silva', logon_type: 'Interactive' },
  { timestamp: '2026-07-21T10:02:00Z', event_id: 4625, source_host: 'WS-05', target_user: 'a.silva', failure_reason: 'Bad password' },
  { timestamp: '2026-07-21T10:05:00Z', event_id: 4688, source_host: 'WS-05', target_user: 'a.silva', process_name: 'cmd.exe', command_line: 'whoami /all' },
  { timestamp: '2026-07-21T10:07:00Z', event_id: 4769, source_host: 'DC01', target_user: 'svc_web', service_name: 'HTTP/intranet.corp.local', ticket_encryption_type: '0x12' },
];

export default function Playground() {
  const [language, setLanguage] = useState('kql');
  const [queryText, setQueryText] = useState('');
  const [result, setResult] = useState(null);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-100">Query Playground</h1>
      <p className="text-sm text-slate-500 mt-1">
        Free-form warm-up space. No scenario, no grading — just a small sample dataset to keep your
        query syntax sharp between investigations.
      </p>

      <div className="mt-6 rounded-lg border border-base-700 bg-base-900 overflow-hidden">
        <QueryEditor
          languages={['kql', 'spl', 'solarwinds']}
          activeLanguage={language}
          onLanguageChange={setLanguage}
          value={queryText}
          onChange={setQueryText}
          onRun={() => setResult(runQuery(queryText, SAMPLE_LOGS))}
          hintsAvailable={false}
          showSubmit={false}
        />
        <ResultsPanel result={result} />
      </div>

      <div className="mt-4 text-xs text-slate-500">
        Sample fields available: timestamp, event_id, source_host, target_user, logon_type,
        failure_reason, process_name, command_line, service_name, ticket_encryption_type.
      </div>
    </div>
  );
}
