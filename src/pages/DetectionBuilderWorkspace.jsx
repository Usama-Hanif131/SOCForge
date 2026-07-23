import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getDetection } from '../detections/index.js';
import { runQuery } from '../lib/queryEngine.js';
import { gradeQuery } from '../lib/gradingEngine.js';
import { saveDetectionAttempt } from '../lib/progressStore.js';
import { DifficultyBadge, MitreBadge } from '../components/Badges.jsx';
import QueryEditor from '../components/QueryEditor.jsx';
import ResultsPanel from '../components/ResultsPanel.jsx';

// Both authored challenges key their false-positive sample rows on
// target_user, whether the query's output is raw filtered rows (target_user
// preserved directly) or aggregated groups (target_user is the group-by
// field) — so checking that field is enough to tell whether a submitted rule
// would still flag a given FP scenario, without needing a full row-identity
// resolver across both result shapes.
function checkFalsePositives(detection, result) {
  return detection.false_positives.map((fp) => {
    const sampleRow = detection.sample_logs[fp.sample_index];
    const stillFlagged = result.rows.some(
      (r) => sampleRow.target_user && r.target_user === sampleRow.target_user
    );
    return { ...fp, stillFlagged };
  });
}

export default function DetectionBuilderWorkspace() {
  const { id } = useParams();
  const detection = getDetection(id);

  const [language, setLanguage] = useState(detection?.supported_languages[0] || 'kql');
  const [queryText, setQueryText] = useState('');
  const [result, setResult] = useState(null);
  const [grading, setGrading] = useState(null);
  const [fpResults, setFpResults] = useState(null);
  const [hintIndex, setHintIndex] = useState(0);
  const [revealedHints, setRevealedHints] = useState([]);
  const [submitWarning, setSubmitWarning] = useState('');

  if (!detection) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-signal-high mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-signal-high" />
          NO MATCHING CHALLENGE
        </div>
        <h1 className="text-xl font-semibold text-slate-100">Detection challenge "{id}" doesn't exist</h1>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          It may have been renamed or removed. Head back to the Detection Builder library to pick
          an active challenge.
        </p>
        <Link
          to="/detection-builder"
          className="inline-block mt-6 px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
        >
          ← Back to Detection Builder
        </Link>
      </div>
    );
  }

  function handleRun() {
    setResult(runQuery(queryText, detection.sample_logs));
  }

  function handleHint() {
    if (hintIndex < detection.hints.length) {
      setRevealedHints((prev) => [...prev, detection.hints[hintIndex]]);
      setHintIndex((i) => i + 1);
    }
  }

  function handleSubmit() {
    if (!queryText.trim()) {
      setSubmitWarning('Write a detection rule before submitting — there\'s nothing here to grade yet.');
      return;
    }
    setSubmitWarning('');
    const g = gradeQuery(queryText, detection);
    const r = runQuery(queryText, detection.sample_logs);
    const fps = checkFalsePositives(detection, r);
    setGrading(g);
    setFpResults(fps);
    setResult(r);
    saveDetectionAttempt(detection.id, {
      score: g.score,
      verdict: g.verdict,
      query: queryText,
      language,
      flaggedFalsePositives: fps.filter((f) => f.stillFlagged).map((f) => f.trigger),
    });
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <Link to="/detection-builder" className="text-xs text-slate-500 hover:text-slate-300">
        ← Back to Detection Builder
      </Link>

      <div className="mt-4 flex items-center gap-2">
        <DifficultyBadge difficulty={detection.difficulty} />
        <MitreBadge technique={detection.technique.technique} name={detection.technique.name} />
        <span className="px-2 py-0.5 rounded bg-base-800 border border-base-600 text-xs font-mono text-slate-400 capitalize">
          {detection.category}
        </span>
      </div>

      <h1 className="text-2xl font-semibold text-slate-100 mt-3">{detection.title}</h1>
      <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-3xl">{detection.context}</p>

      <div className="mt-6 rounded-lg border border-base-700 bg-base-900 p-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
          Available Log Sources
        </div>
        {detection.available_log_sources.map((src) => (
          <div key={src.source} className="text-sm">
            <div className="text-slate-300">
              <span className="font-mono text-accent">{src.source}</span> — {src.description}
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {src.fields.map((f) => (
                <span key={f} className="px-1.5 py-0.5 rounded bg-base-800 border border-base-600 text-[11px] font-mono text-slate-400">
                  {f}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {revealedHints.length > 0 && (
        <div className="mt-3 p-3 rounded-lg border border-signal-medium/30 bg-signal-medium/10 space-y-1">
          {revealedHints.map((h, i) => (
            <div key={i} className="text-xs text-signal-medium">
              <span className="font-semibold">Hint {i + 1}:</span> {h}
            </div>
          ))}
          {hintIndex >= detection.hints.length && (
            <div className="text-xs text-slate-500 pt-1 border-t border-signal-medium/20 mt-2">
              That's every hint for this challenge.
            </div>
          )}
        </div>
      )}

      <div className="mt-3 rounded-lg border border-base-700 bg-base-900 overflow-hidden">
        <QueryEditor
          languages={detection.supported_languages}
          activeLanguage={language}
          onLanguageChange={setLanguage}
          value={queryText}
          onChange={(v) => {
            setQueryText(v);
            if (submitWarning) setSubmitWarning('');
          }}
          onRun={handleRun}
          onHint={handleHint}
          onSubmit={handleSubmit}
          hintsAvailable={hintIndex < detection.hints.length}
        />
        <ResultsPanel result={result} />
      </div>

      {submitWarning && (
        <div className="mt-3 p-3 rounded-lg border border-signal-high/30 bg-signal-high/10 text-xs text-signal-high">
          {submitWarning}
        </div>
      )}

      {grading && (
        <div className="mt-3 p-4 rounded-lg border border-base-700 bg-base-900">
          <div className="text-sm font-medium text-slate-200">
            Score: {grading.score}%
            {grading.verdict === 'detected' && <span className="text-signal-resolved"> — Rule structurally complete</span>}
            {grading.verdict === 'partial' && <span className="text-signal-medium"> — Partial</span>}
            {grading.verdict === 'needs-work' && <span className="text-signal-critical"> — Needs work</span>}
          </div>
          {grading.missing.length > 0 && (
            <div className="text-xs text-slate-500 mt-1">Missing: {grading.missing.join(', ')}</div>
          )}
        </div>
      )}

      {fpResults && (
        <div className="mt-3 rounded-lg border border-base-700 bg-base-900 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
            False-Positive Check
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Beyond passing the checklist, a real rule has to survive contact with legitimate
            traffic. Here's what your current rule does against known benign look-alikes:
          </p>
          <ul className="space-y-2">
            {fpResults.map((fp, i) => (
              <li key={i} className="text-xs flex items-start gap-2">
                <span className={fp.stillFlagged ? 'text-signal-critical' : 'text-signal-resolved'}>
                  {fp.stillFlagged ? '⚠' : '✔'}
                </span>
                <div>
                  <div className={fp.stillFlagged ? 'text-slate-300' : 'text-slate-500'}>{fp.trigger}</div>
                  {fp.stillFlagged ? (
                    <div className="text-slate-500 mt-0.5">Your rule still flags this. Fix: {fp.mitigation}</div>
                  ) : (
                    <div className="text-signal-resolved/80 mt-0.5">Your rule correctly does not flag this.</div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
