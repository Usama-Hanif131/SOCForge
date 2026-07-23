export default function Timeline({ events }) {
  return (
    <div className="h-full flex flex-col">
      <div className="px-3 py-2 border-b border-base-700 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Investigation Timeline
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin p-3">
        <ol className="relative border-l border-base-600 ml-1.5 space-y-4">
          {events.map((e, i) => (
            <li key={i} className="relative ml-4">
              <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-accent" />
              <div className="text-xs font-mono text-accent">{e.time}</div>
              <div className="text-sm text-slate-300">{e.label}</div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
