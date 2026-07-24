import { useParams, Link } from 'react-router-dom';
import { getScenario } from '../scenarios/index.js';
import { DifficultyBadge, MitreBadge } from '../components/Badges.jsx';
import ScenarioNotFound from '../components/ScenarioNotFound.jsx';

export default function ScenarioBriefing() {
  const { id } = useParams();
  const scenario = getScenario(id);

  if (!scenario) return <ScenarioNotFound scenarioId={id} />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <Link to="/scenarios" className="text-xs text-slate-500 hover:text-slate-300">← Back to library</Link>

      <div className="mt-4 flex items-center gap-2">
        <DifficultyBadge difficulty={scenario.difficulty} />
        {scenario.mitre.map((m) => (
          <MitreBadge key={m.technique} technique={m.technique} name={m.name} />
        ))}
      </div>

      <h1 className="text-2xl font-semibold text-slate-100 mt-3">{scenario.title}</h1>

      <div className="flex gap-4 text-xs text-slate-500 mt-2">
        <span>~{scenario.estimated_minutes} min</span>
        <span>Log sources: {scenario.log_sources.join(', ')}</span>
        <span>Languages: {scenario.supported_languages.join(', ').toUpperCase()}</span>
      </div>

      <div className="mt-6 p-4 rounded-lg border border-base-700 bg-base-900 leading-relaxed text-sm text-slate-300">
        {scenario.briefing}
      </div>

      <div className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
          Learning Outcomes
        </h2>
        <ul className="space-y-1.5">
          {scenario.learning_outcomes.map((o, i) => (
            <li key={i} className="text-sm text-slate-400 flex gap-2">
              <span className="text-accent">→</span>{o}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 flex items-center gap-3">
        <Link
          to={`/scenarios/${scenario.id}/investigate`}
          className="inline-block px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
        >
          Begin Investigation →
        </Link>
        {scenario.writeup && (
          <Link
            to={`/scenarios/${scenario.id}/writeup`}
            title="Contains the full solution and analysis"
            className="inline-block px-4 py-2.5 rounded-md border border-base-600 text-slate-400 font-medium text-sm hover:bg-base-800 hover:text-slate-200 transition-colors"
          >
            📖 Read Full Writeup <span className="text-slate-600">(spoilers)</span>
          </Link>
        )}
      </div>
    </div>
  );
}
