const DIFFICULTY_STYLES = {
  beginner: 'bg-signal-resolved/15 text-signal-resolved border-signal-resolved/30',
  intermediate: 'bg-signal-medium/15 text-signal-medium border-signal-medium/30',
  advanced: 'bg-signal-high/15 text-signal-high border-signal-high/30',
  expert: 'bg-signal-critical/15 text-signal-critical border-signal-critical/30',
};

export function DifficultyBadge({ difficulty }) {
  const style = DIFFICULTY_STYLES[difficulty] || DIFFICULTY_STYLES.beginner;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-medium uppercase tracking-wide ${style}`}>
      {difficulty}
    </span>
  );
}

export function MitreBadge({ technique, name }) {
  return (
    <span
      title={name}
      className="inline-flex items-center px-2 py-0.5 rounded bg-base-800 border border-base-600 text-xs font-mono text-slate-300"
    >
      {technique}
    </span>
  );
}

export function StatusPill({ status }) {
  const map = {
    completed: { label: 'Completed', cls: 'text-signal-resolved' },
    'in-progress': { label: 'In Progress', cls: 'text-signal-medium' },
    'not-started': { label: 'Not Started', cls: 'text-slate-500' },
  };
  const item = map[status] || map['not-started'];
  return <span className={`text-xs font-medium ${item.cls}`}>{item.label}</span>;
}
