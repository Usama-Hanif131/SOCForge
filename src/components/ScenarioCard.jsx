import { Link } from 'react-router-dom';
import { DifficultyBadge, MitreBadge, StatusPill } from './Badges.jsx';
import { getProgress } from '../lib/progressStore.js';

export default function ScenarioCard({ scenario }) {
  const progress = getProgress(scenario.id);

  return (
    <Link
      to={`/scenarios/${scenario.id}`}
      className="block p-4 rounded-lg border border-base-700 bg-base-900 hover:border-accent/50 hover:bg-base-800 transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-100 text-sm leading-snug">{scenario.title}</h3>
        <DifficultyBadge difficulty={scenario.difficulty} />
      </div>
      <div className="flex flex-wrap gap-1 mt-2">
        {scenario.mitre.map((m) => (
          <MitreBadge key={m.technique} technique={m.technique} name={m.name} />
        ))}
      </div>
      <div className="flex items-center justify-between mt-3 text-xs text-slate-500">
        <span>~{scenario.estimated_minutes} min · {scenario.log_sources.length} log source{scenario.log_sources.length > 1 ? 's' : ''}</span>
        <StatusPill status={progress.status} />
      </div>
    </Link>
  );
}
