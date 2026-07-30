import { useState } from 'react';
import { runQueryAgainstTables } from '../lib/queryEngine.js';
import { SENTINEL_TABLES, listTableNames } from '../data/sentinel/index.js';
import QueryEditor from '../components/QueryEditor.jsx';
import ResultsPanel from '../components/ResultsPanel.jsx';
import TableReference from '../components/TableReference.jsx';

const TABLE_NAMES = listTableNames();

export default function Playground() {
  const [language, setLanguage] = useState('kql');
  const [queryText, setQueryText] = useState('');
  const [result, setResult] = useState(null);
  const [activeTable, setActiveTable] = useState(TABLE_NAMES[0]);

  function pickTable(name) {
    setActiveTable(name);
    if (!queryText.trim()) setQueryText(name);
  }

  const tableForReference = { name: activeTable, ...SENTINEL_TABLES[activeTable].schema, sample_rows: SENTINEL_TABLES[activeTable].rows };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-100">Query Playground</h1>
      <p className="text-sm text-slate-500 mt-1">
        Free-form warm-up space. No scenario, no grading — just the full centralized Sentinel/Defender
        table set to explore. Type any real table name (SecurityEvent, EmailUrlInfo, DeviceProcessEvents,
        ...) and the query resolves against that table's actual data, same as the Learn exercises.
      </p>

      <div className="mt-6 grid grid-cols-12 gap-4">
        <div className="col-span-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Tables</div>
          <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
            {TABLE_NAMES.map((name) => (
              <button
                key={name}
                onClick={() => pickTable(name)}
                className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-mono border transition-colors ${
                  activeTable === name
                    ? 'bg-accent text-base-950 border-accent'
                    : 'border-base-700 text-slate-400 hover:text-slate-200 hover:border-base-600'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className="col-span-9 space-y-4">
          <TableReference table={tableForReference} />

          <div className="rounded-lg border border-base-700 bg-base-900 overflow-hidden">
            <QueryEditor
              languages={['kql', 'spl', 'solarwinds']}
              activeLanguage={language}
              onLanguageChange={setLanguage}
              value={queryText}
              onChange={setQueryText}
              onRun={() => setResult(runQueryAgainstTables(queryText, SENTINEL_TABLES))}
              hintsAvailable={false}
              showSubmit={false}
            />
            <ResultsPanel result={result} />
          </div>
        </div>
      </div>
    </div>
  );
}
