import { Link } from 'react-router-dom';

export default function ScenarioNotFound({ scenarioId }) {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="inline-flex items-center gap-2 text-xs font-mono text-signal-high mb-4">
        <span className="w-1.5 h-1.5 rounded-full bg-signal-high" />
        NO MATCHING CASE FILE
      </div>
      <h1 className="text-xl font-semibold text-slate-100">
        Scenario "{scenarioId}" doesn't exist
      </h1>
      <p className="mt-2 text-sm text-slate-400 leading-relaxed">
        It may have been renamed, removed, or the link is stale. Head back to the library to pick
        an active investigation.
      </p>
      <Link
        to="/scenarios"
        className="inline-block mt-6 px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
      >
        ← Back to Scenario Library
      </Link>
    </div>
  );
}
