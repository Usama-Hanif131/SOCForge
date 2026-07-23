import { useState } from 'react';

const ZONE_ORDER = ['external', 'dmz', 'internal'];

const ZONE_STYLES = {
  external: {
    label: 'External',
    text: 'text-signal-critical',
    border: 'border-signal-critical/40',
    dot: 'bg-signal-critical',
  },
  dmz: {
    label: 'DMZ',
    text: 'text-signal-high',
    border: 'border-signal-high/40',
    dot: 'bg-signal-high',
  },
  internal: {
    label: 'Internal',
    text: 'text-accent',
    border: 'border-accent/40',
    dot: 'bg-accent',
  },
};

export default function NetworkMap({ hosts, timeline = [] }) {
  const [selected, setSelected] = useState(null);

  const observedHostnames = new Set(
    timeline.flatMap((e) => hosts.filter((h) => e.label.includes(h.hostname)).map((h) => h.hostname))
  );

  const zones = ZONE_ORDER.map((zone) => ({
    zone,
    hosts: hosts.filter((h) => h.zone === zone),
  })).filter((z) => z.hosts.length > 0);

  return (
    <div className="h-full flex flex-col">
      <div className="px-3 py-2 border-b border-base-700 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Network Topology
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-0">
        {zones.map(({ zone, hosts: zoneHosts }, zi) => {
          const style = ZONE_STYLES[zone] || ZONE_STYLES.internal;
          return (
            <div key={zone}>
              <div className={`flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest ${style.text} mb-1.5`}>
                <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                {style.label}
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {zoneHosts.map((host) => {
                  const isSelected = selected?.hostname === host.hostname;
                  const isObserved = observedHostnames.has(host.hostname);
                  return (
                    <button
                      key={host.hostname}
                      onClick={() => setSelected(isSelected ? null : host)}
                      className={`relative text-left px-2.5 py-1.5 rounded-md border bg-base-900 transition-all ${
                        isSelected
                          ? `${style.border} ring-1 ring-inset ${style.border} bg-base-800`
                          : 'border-base-600 hover:border-base-500 hover:bg-base-800/60'
                      }`}
                    >
                      {isObserved && (
                        <span
                          className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${style.dot} animate-pulse`}
                          title="Referenced in the investigation timeline"
                        />
                      )}
                      <div className="text-xs font-mono font-medium text-slate-200">{host.hostname}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{host.ip}</div>
                    </button>
                  );
                })}
              </div>
              {zi < zones.length - 1 && (
                <div className="flex justify-center mb-2 text-slate-700 select-none" aria-hidden="true">
                  <svg width="16" height="14" viewBox="0 0 16 14" fill="none">
                    <path d="M8 0v9m0 0-4-4m4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selected && (
        <div className="border-t border-base-700 p-3 text-xs space-y-1 bg-base-900 animate-[fadeIn_0.15s_ease-out]">
          <div className="flex items-center justify-between">
            <div className="font-semibold text-slate-200 font-mono">{selected.hostname}</div>
            <button onClick={() => setSelected(null)} className="text-slate-600 hover:text-slate-400" aria-label="Close">
              ✕
            </button>
          </div>
          <div className="text-slate-400">IP: <span className="font-mono text-slate-300">{selected.ip}</span></div>
          <div className="text-slate-400">Role: <span className="text-slate-300">{selected.role}</span></div>
          <div className="text-slate-400">
            Zone: <span className={ZONE_STYLES[selected.zone]?.text}>{ZONE_STYLES[selected.zone]?.label || selected.zone}</span>
          </div>
          {observedHostnames.has(selected.hostname) && (
            <div className="text-slate-500 pt-1 italic">Appears in the investigation timeline.</div>
          )}
        </div>
      )}
    </div>
  );
}
