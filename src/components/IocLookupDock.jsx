import { useState } from 'react';

const PLATFORMS = [
  {
    key: 'virustotal',
    label: 'VirusTotal',
    short: 'VT',
    placeholder: 'Hash, URL, IP, or domain...',
    buildUrl: (q) => `https://www.virustotal.com/gui/search/${encodeURIComponent(q)}`,
  },
  {
    key: 'hybrid-analysis',
    label: 'Hybrid Analysis',
    short: 'HA',
    placeholder: 'Hash, URL, or filename...',
    buildUrl: (q) => `https://www.hybrid-analysis.com/search?query=${encodeURIComponent(q)}`,
  },
  {
    key: 'urlscan',
    label: 'urlscan.io',
    short: 'US',
    placeholder: 'URL or domain...',
    buildUrl: (q) => `https://urlscan.io/search/#${encodeURIComponent(q)}`,
  },
];

// VirusTotal / Hybrid Analysis / urlscan all send anti-clickjacking headers
// (X-Frame-Options / CSP frame-ancestors) that block real iframe embedding —
// there's no in-page way around that. A reused, *named* popup window is the
// closest practical substitute for "check it without leaving this tab":
// clicking Look Up again re-navigates the same floating window instead of
// spawning a new one each time.
function openLookup(url) {
  const width = 900;
  const height = 800;
  const left = window.screenX + Math.max(window.outerWidth - width - 20, 0);
  const top = window.screenY + 60;
  const win = window.open(url, 'cybersoc-ioc-lookup', `width=${width},height=${height},left=${left},top=${top}`);
  if (win) {
    win.opener = null; // sever opener access without breaking name-based window reuse
    win.focus();
  }
}

export default function IocLookupDock({ iocs = [] }) {
  const [activeKey, setActiveKey] = useState(null);
  const [query, setQuery] = useState('');

  const active = PLATFORMS.find((p) => p.key === activeKey);

  function toggle(key) {
    setActiveKey((prev) => (prev === key ? null : key));
  }

  function handleLookup() {
    if (!active || !query.trim()) return;
    openLookup(active.buildUrl(query.trim()));
  }

  return (
    <div className="fixed right-0 top-1/2 -translate-y-1/2 z-40 flex items-start">
      {active && (
        <div className="w-72 rounded-l-lg border border-r-0 border-base-700 bg-base-900 shadow-xl shadow-black/40">
          <div className="flex items-center justify-between px-3 py-2 border-b border-base-700">
            <span className="text-xs font-semibold text-slate-200">{active.label}</span>
            <button onClick={() => setActiveKey(null)} className="text-slate-600 hover:text-slate-400" aria-label="Close">
              ✕
            </button>
          </div>
          <div className="p-3 space-y-2">
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {active.label} blocks in-page embedding, so "Look Up" opens it in a small floating window instead of a
              new browser tab.
            </p>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
              placeholder={active.placeholder}
              spellCheck={false}
              className="w-full bg-base-950 border border-base-600 rounded-md px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <button
              onClick={handleLookup}
              disabled={!query.trim()}
              className="w-full px-3 py-1.5 text-xs font-medium rounded-md bg-accent text-base-950 hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Look Up →
            </button>

            {iocs.length > 0 && (
              <div className="pt-1">
                <div className="text-[10px] uppercase tracking-wide text-slate-600 mb-1">Scenario IOCs</div>
                <div className="flex flex-wrap gap-1">
                  {iocs.map((ioc, i) => (
                    <button
                      key={i}
                      onClick={() => setQuery(ioc.value)}
                      title={`Use ${ioc.value}`}
                      className="px-1.5 py-0.5 rounded bg-base-800 border border-base-600 text-[10px] font-mono text-slate-400 hover:text-slate-200 hover:border-base-500"
                    >
                      {ioc.value}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col rounded-l-lg overflow-hidden border border-r-0 border-base-700 bg-base-900 shadow-lg shadow-black/30">
        {PLATFORMS.map((p) => (
          <button
            key={p.key}
            onClick={() => toggle(p.key)}
            title={p.label}
            className={`px-2 py-3 text-[10px] font-mono font-semibold tracking-wide border-b border-base-700 last:border-b-0 transition-colors ${
              activeKey === p.key ? 'bg-accent text-base-950' : 'text-slate-400 hover:text-slate-200 hover:bg-base-800'
            }`}
          >
            {p.short}
          </button>
        ))}
      </div>
    </div>
  );
}
