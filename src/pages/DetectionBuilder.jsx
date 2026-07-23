import { Link } from 'react-router-dom';
import { DETECTIONS } from '../detections/index.js';
import { DifficultyBadge, MitreBadge, StatusPill } from '../components/Badges.jsx';
import { getDetectionProgress } from '../lib/progressStore.js';

export default function DetectionBuilder() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-100">Detection Builder</h1>
      <p className="text-sm text-slate-500 mt-1 max-w-2xl">
        Given an attack technique and the log sources available, write a detection rule from
        scratch and get graded — then see which legitimate activity your rule would also flag, and
        tune it. Unlike the scenario investigations, there's no narrative to follow: just the
        technique, the schema, and the false positives you'll have to think through yourself.
      </p>

      <div className="grid md:grid-cols-2 gap-4 mt-6">
        {DETECTIONS.map((d) => {
          const progress = getDetectionProgress(d.id);
          return (
            <Link
              key={d.id}
              to={`/detection-builder/${d.id}`}
              className="block p-4 rounded-lg border border-base-700 bg-base-900 hover:border-accent/50 hover:bg-base-800 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-slate-100 text-sm leading-snug">{d.title}</h3>
                <DifficultyBadge difficulty={d.difficulty} />
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                <MitreBadge technique={d.technique.technique} name={d.technique.name} />
                <span className="px-2 py-0.5 rounded bg-base-800 border border-base-600 text-xs font-mono text-slate-400 capitalize">
                  {d.category}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-3 leading-relaxed line-clamp-2">{d.context}</p>
              <div className="flex items-center justify-between mt-3 text-xs text-slate-500">
                <span>{d.available_log_sources.length} log source{d.available_log_sources.length > 1 ? 's' : ''} · {d.false_positives.length} known FP scenario{d.false_positives.length > 1 ? 's' : ''}</span>
                <StatusPill status={progress.status} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
