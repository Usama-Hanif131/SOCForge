import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getLesson, getAdjacentLessons } from '../lessons/index.js';
import { checkExercise } from '../lib/lessonEngine.js';
import QueryEditor from '../components/QueryEditor.jsx';
import ResultsPanel from '../components/ResultsPanel.jsx';

function TableReference({ table }) {
  const previewRows = table.sample_rows.slice(0, 4);
  const columns = previewRows.length > 0 ? Object.keys(previewRows[0]) : [];

  return (
    <div className="rounded-lg border border-base-700 bg-base-900 p-4">
      <div className="text-xs font-mono text-accent">{table.name}</div>
      <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{table.description}</p>

      <div className="mt-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Fields</div>
        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5">
          {table.fields.map((f) => (
            <div key={f.name} className="text-xs">
              <span className="font-mono text-slate-200">{f.name}</span>
              <span className="text-slate-600"> ({f.type})</span>
              <span className="text-slate-500"> — {f.description}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          Sample Data ({table.sample_rows.length} rows total, showing {previewRows.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col} className="text-left px-2 py-1 text-slate-500 font-medium border-b border-base-700 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row, i) => (
                <tr key={i} className="border-b border-base-800">
                  {columns.map((col) => (
                    <td key={col} className="px-2 py-1 text-slate-300 whitespace-nowrap max-w-[240px] truncate">
                      {String(row[col] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StepCard({ step, index }) {
  return (
    <div className="rounded-lg border border-base-700 bg-base-900 p-4">
      <div className="text-sm font-medium text-slate-200">{step.title}</div>
      <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{step.explanation}</p>
      <pre className="mt-3 text-xs font-mono bg-base-950 border border-base-700 rounded-md p-3 overflow-x-auto text-accent whitespace-pre-wrap">{step.example_query}</pre>
      <div className="text-xs text-slate-500 mt-2">{step.example_note}</div>
    </div>
  );
}

function Exercise({ exercise, index, language }) {
  const [queryText, setQueryText] = useState('');
  const [result, setResult] = useState(null);
  const [graded, setGraded] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  return (
    <div className="rounded-lg border border-base-700 bg-base-900 overflow-hidden">
      <div className="p-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Exercise {index + 1}</div>
        <p className="text-sm text-slate-200 mt-1.5 leading-relaxed">{exercise.prompt}</p>
      </div>

      <QueryEditor
        languages={[language]}
        activeLanguage={language}
        onLanguageChange={() => {}}
        value={queryText}
        onChange={(v) => {
          setQueryText(v);
          setGraded(null);
        }}
        onRun={() => setResult(checkExercise(queryText, exercise).result)}
        onHint={() => setShowHint(true)}
        onSubmit={() => {
          const g = checkExercise(queryText, exercise);
          setGraded(g);
          setResult(g.result);
        }}
        hintsAvailable={!showHint}
        submitLabel="Check Answer"
      />
      <ResultsPanel result={result} />

      {showHint && (
        <div className="mx-4 mb-4 p-3 rounded-lg border border-signal-medium/30 bg-signal-medium/10 text-xs text-signal-medium">
          <span className="font-semibold">Hint:</span> {exercise.hint}
        </div>
      )}

      {graded && (
        <div className={`mx-4 mb-4 p-3 rounded-lg border text-xs ${
          graded.passed
            ? 'border-signal-resolved/30 bg-signal-resolved/10 text-signal-resolved'
            : 'border-signal-high/30 bg-signal-high/10 text-signal-high'
        }`}>
          <div className="font-medium">
            {graded.attempted ? `Score: ${graded.score}%` : 'Write a query first'}
            {graded.passed && ' — nailed it.'}
          </div>
          {graded.checks.length > 0 && (
            <ul className="mt-1.5 space-y-0.5">
              {graded.checks.map((c, i) => (
                <li key={i} className={c.found ? 'text-signal-resolved' : 'text-slate-500'}>
                  {c.found ? '✔' : '✘'} {c.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mx-4 mb-4 flex items-center gap-3">
        <button
          onClick={() => setShowSolution((s) => !s)}
          className="text-xs text-slate-500 hover:text-slate-300 underline underline-offset-2"
        >
          {showSolution ? 'Hide solution' : 'Show solution'}
        </button>
      </div>

      {showSolution && (
        <div className="mx-4 mb-4 p-3 rounded-lg border border-base-700 bg-base-950">
          <pre className="text-xs font-mono text-accent overflow-x-auto whitespace-pre-wrap">{exercise.solution}</pre>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">{exercise.solutionExplanation}</p>
        </div>
      )}
    </div>
  );
}

export default function LessonDetail() {
  const { trackId, lessonId } = useParams();
  const found = getLesson(trackId, lessonId);

  if (!found) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-slate-100">Lesson not found</h1>
        <Link to="/learn" className="inline-block mt-6 px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors">
          ← Back to Learn
        </Link>
      </div>
    );
  }

  const { track, lesson } = found;
  const { prev, next } = getAdjacentLessons(trackId, lessonId);

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between">
        <Link to="/learn" className="text-xs text-slate-500 hover:text-slate-300">← Back to Learn</Link>
        <span className="text-xs font-mono text-accent">{track.name}</span>
      </div>

      <h1 className="text-2xl font-semibold text-slate-100 mt-3">{lesson.title}</h1>
      <div className="text-sm text-slate-500 mt-1">~{lesson.estimated_minutes} min</div>

      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">Table Reference</h2>
        <TableReference table={lesson.table} />
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">Step by Step</h2>
        <div className="space-y-3">
          {lesson.steps.map((step, i) => (
            <StepCard key={i} step={step} index={i} />
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">Practice Exercises</h2>
        <div className="space-y-4">
          {lesson.exercises.map((ex, i) => (
            <Exercise key={ex.id} exercise={ex} index={i} language={track.id} />
          ))}
        </div>
      </section>

      <div className="mt-10 flex items-center justify-between">
        {prev ? (
          <Link to={`/learn/${track.id}/${prev.id}`} className="text-sm text-slate-400 hover:text-slate-200">
            ← {prev.title}
          </Link>
        ) : <span />}
        {next ? (
          <Link
            to={`/learn/${track.id}/${next.id}`}
            className="px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
          >
            Next: {next.title} →
          </Link>
        ) : (
          <Link
            to="/learn"
            className="px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
          >
            Back to Learn →
          </Link>
        )}
      </div>
    </div>
  );
}
