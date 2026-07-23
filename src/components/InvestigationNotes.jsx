import { useState } from 'react';

export default function InvestigationNotes({ scenario, grading }) {
  const [copiedIndex, setCopiedIndex] = useState(null);

  function copyIoc(value, i) {
    navigator.clipboard?.writeText(value);
    setCopiedIndex(i);
    setTimeout(() => setCopiedIndex((prev) => (prev === i ? null : prev)), 1200);
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-3 py-2 border-b border-base-700 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Investigation Notes
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-4 text-sm">
        <div>
          <div className="text-xs text-slate-500 mb-1">MITRE ATT&CK</div>
          <div className="flex flex-wrap gap-1">
            {scenario.mitre.map((m) => (
              <span key={m.technique} className="px-2 py-0.5 rounded bg-base-800 border border-base-600 text-xs font-mono text-slate-300">
                {m.technique}
              </span>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 mb-1">Known IOCs</div>
          <ul className="space-y-1">
            {scenario.iocs.map((ioc, i) => (
              <li
                key={i}
                className="text-xs font-mono text-slate-300 bg-base-900 border border-base-700 rounded px-2 py-1 flex items-center justify-between gap-2"
              >
                <span className="truncate">
                  <span className="text-slate-500">{ioc.type}:</span> {ioc.value}
                </span>
                <button
                  onClick={() => copyIoc(ioc.value, i)}
                  title="Copy to clipboard"
                  className="shrink-0 text-[10px] px-1.5 py-0.5 rounded border border-base-600 text-slate-500 hover:text-slate-200 hover:border-base-500 transition-colors"
                >
                  {copiedIndex === i ? 'Copied' : 'Copy'}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="text-xs text-slate-500 mb-1">Detection Checklist</div>
          {!grading && <div className="text-xs text-slate-600 italic">Run and submit a query to see feedback here.</div>}
          {grading && (
            <ul className="space-y-1">
              {[...grading.fieldResults, ...grading.logicResults].map((c) => (
                <li key={c.key} className="text-xs flex items-start gap-1.5">
                  <span className={c.found ? 'text-signal-resolved' : 'text-signal-critical'}>
                    {c.found ? '✔' : '✘'}
                  </span>
                  <span className={c.found ? 'text-slate-300' : 'text-slate-500'}>{c.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
