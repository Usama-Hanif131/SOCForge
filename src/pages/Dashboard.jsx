import { Link } from 'react-router-dom';
import { SCENARIOS } from '../scenarios/index.js';
import { DifficultyBadge } from '../components/Badges.jsx';

const TIERS = ['beginner', 'intermediate', 'advanced', 'expert'];

export default function Dashboard() {
  const counts = TIERS.map((tier) => ({
    tier,
    count: SCENARIOS.filter((s) => s.difficulty === tier).length,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="max-w-2xl">
        <div className="flex items-center gap-2 text-xs font-mono text-signal-resolved mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-signal-resolved animate-pulse" />
          PRACTICE ENVIRONMENT ONLINE
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-slate-100 tracking-tight">
          Learn. Investigate. Detect. Respond.
        </h1>
        <p className="mt-4 text-slate-400 leading-relaxed">
          Practice real detection engineering and SOC investigation workflows against
          realistic, multi-source simulated logs. Write actual KQL, SPL, and SolarWinds
          queries. No live infrastructure required.
        </p>
        <Link
          to="/scenarios"
          className="inline-block mt-6 px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
        >
          Start Investigating →
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-12">
        {counts.map(({ tier, count }) => (
          <Link
            key={tier}
            to="/scenarios"
            className="p-4 rounded-lg border border-base-700 bg-base-900 hover:border-accent/40 transition-colors"
          >
            <DifficultyBadge difficulty={tier} />
            <div className="mt-2 text-2xl font-semibold text-slate-100">{count}</div>
            <div className="text-xs text-slate-500">scenario{count === 1 ? '' : 's'}</div>
          </Link>
        ))}
      </div>

      <div className="mt-12">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400 mb-3">
          Recently Added
        </h2>
        <div className="grid md:grid-cols-3 gap-3">
          {SCENARIOS.map((s) => (
            <Link
              key={s.id}
              to={`/scenarios/${s.id}`}
              className="p-4 rounded-lg border border-base-700 bg-base-900 hover:border-accent/40 transition-colors"
            >
              <div className="text-sm font-medium text-slate-200">{s.title}</div>
              <div className="text-xs text-slate-500 mt-1">{s.category} · {s.mitre[0]?.technique}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
