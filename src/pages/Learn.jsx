import { Link } from 'react-router-dom';
import { LESSON_TRACKS } from '../lessons/index.js';

export default function Learn() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-100">Learn Query Languages</h1>
      <p className="text-sm text-slate-400 mt-2 leading-relaxed max-w-2xl">
        Before jumping into the scenario labs, build up the query syntax itself — one language at a
        time, against the real tables and field names those SIEM platforms actually use. Each lesson
        walks through the syntax step by step, then gives you practice exercises with a live query
        editor and instant feedback, so you're not learning KQL/SPL/SolarWinds for the first time in
        the middle of an active investigation.
      </p>

      <div className="mt-8 space-y-6">
        {LESSON_TRACKS.map((track) => (
          <div key={track.id} className="rounded-lg border border-base-700 bg-base-900 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-accent uppercase tracking-wide">{track.name}</div>
                <h2 className="text-lg font-semibold text-slate-100 mt-0.5">{track.platform}</h2>
                <p className="text-sm text-slate-400 mt-1 max-w-xl">{track.description}</p>
              </div>
              <span className="text-xs text-slate-500 shrink-0">{track.lessons.length} lessons</span>
            </div>

            <ol className="mt-4 space-y-2">
              {track.lessons.map((lesson, i) => (
                <li key={lesson.id}>
                  <Link
                    to={`/learn/${track.id}/${lesson.id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-md border border-base-700 hover:border-accent/50 hover:bg-base-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-base-800 border border-base-600 flex items-center justify-center text-xs font-mono text-slate-400 shrink-0">
                        {i + 1}
                      </span>
                      <div>
                        <div className="text-sm font-medium text-slate-200">{lesson.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Table{lesson.tables ? 's' : ''}: {(lesson.tables || [lesson.table]).map((t) => t.name).join(', ')}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500 shrink-0">~{lesson.estimated_minutes} min</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}
