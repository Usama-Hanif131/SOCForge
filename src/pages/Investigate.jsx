import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getScenario, getAllLogsForScenario } from '../scenarios/index.js';
import { runQuery } from '../lib/queryEngine.js';
import { gradeQuery } from '../lib/gradingEngine.js';
import { saveAttempt } from '../lib/progressStore.js';
import NetworkMap from '../components/NetworkMap.jsx';
import Timeline from '../components/Timeline.jsx';
import InvestigationNotes from '../components/InvestigationNotes.jsx';
import QueryEditor from '../components/QueryEditor.jsx';
import ResultsPanel from '../components/ResultsPanel.jsx';
import ScenarioNotFound from '../components/ScenarioNotFound.jsx';

export default function Investigate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const scenario = getScenario(id);
  const allLogs = getAllLogsForScenario(id);

  const [language, setLanguage] = useState(scenario?.supported_languages[0] || 'kql');
  const [activeSource, setActiveSource] = useState(scenario?.log_sources[0]);
  const [queryText, setQueryText] = useState('');
  const [result, setResult] = useState(null);
  const [grading, setGrading] = useState(null);
  const [hintIndex, setHintIndex] = useState(0);
  const [revealedHints, setRevealedHints] = useState([]);
  const [submitWarning, setSubmitWarning] = useState('');

  if (!scenario) return <ScenarioNotFound scenarioId={id} />;

  const logRows = allLogs[activeSource] || [];

  function handleRun() {
    setResult(runQuery(queryText, logRows));
  }

  function handleHint() {
    if (hintIndex < scenario.hints.length) {
      setRevealedHints((prev) => [...prev, scenario.hints[hintIndex]]);
      setHintIndex((i) => i + 1);
    }
  }

  function handleSubmit() {
    if (!queryText.trim()) {
      setSubmitWarning('Write a query before submitting — there\'s nothing here to grade yet.');
      return;
    }
    setSubmitWarning('');
    const g = gradeQuery(queryText, scenario);
    setGrading(g);
    saveAttempt(scenario.id, { score: g.score, verdict: g.verdict, query: queryText, language });
    if (g.verdict === 'detected') {
      navigate(`/scenarios/${scenario.id}/report`, { state: { grading: g, queryText, language } });
    }
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-xs text-slate-500">Investigating</div>
          <h1 className="text-lg font-semibold text-slate-100">{scenario.title}</h1>
        </div>
        {scenario.log_sources.length > 1 ? (
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500 mr-1">Log source:</span>
            {scenario.log_sources.map((src) => (
              <button
                key={src}
                onClick={() => setActiveSource(src)}
                className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors ${
                  activeSource === src
                    ? 'bg-accent text-base-950 border-accent'
                    : 'border-base-600 text-slate-400 hover:text-slate-200'
                }`}
              >
                {src}
              </button>
            ))}
          </div>
        ) : (
          <div className="text-xs text-slate-500 font-mono">Log source: {scenario.log_sources[0]}</div>
        )}
      </div>

      <div className="grid grid-cols-12 gap-3 h-[560px]">
        <div className="col-span-3 rounded-lg border border-base-700 bg-base-900 overflow-hidden">
          <NetworkMap hosts={scenario.network.hosts} timeline={scenario.timeline} />
        </div>
        <div className="col-span-5 rounded-lg border border-base-700 bg-base-900 overflow-hidden">
          <Timeline events={scenario.timeline} />
        </div>
        <div className="col-span-4 rounded-lg border border-base-700 bg-base-900 overflow-hidden">
          <InvestigationNotes scenario={scenario} grading={grading} />
        </div>
      </div>

      {revealedHints.length > 0 && (
        <div className="mt-3 p-3 rounded-lg border border-signal-medium/30 bg-signal-medium/10 space-y-1">
          {revealedHints.map((h, i) => (
            <div key={i} className="text-xs text-signal-medium">
              <span className="font-semibold">Hint {i + 1}:</span> {h}
            </div>
          ))}
          {hintIndex >= scenario.hints.length && (
            <div className="text-xs text-slate-500 pt-1 border-t border-signal-medium/20 mt-2">
              That's every hint for this investigation — you have what you need to write the detection.
            </div>
          )}
        </div>
      )}

      <div className="mt-3 rounded-lg border border-base-700 bg-base-900 overflow-hidden">
        <QueryEditor
          languages={scenario.supported_languages}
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
          hintsAvailable={hintIndex < scenario.hints.length}
        />
        <ResultsPanel result={result} />
      </div>

      {submitWarning && (
        <div className="mt-3 p-3 rounded-lg border border-signal-high/30 bg-signal-high/10 text-xs text-signal-high">
          {submitWarning}
        </div>
      )}

      {grading && grading.verdict !== 'detected' && (
        <div className="mt-3 p-4 rounded-lg border border-base-700 bg-base-900">
          <div className="text-sm font-medium text-slate-200">
            Score: {grading.score}% — {grading.verdict === 'partial' ? 'Partial detection' : 'Needs work'}
          </div>
          <div className="text-xs text-slate-500 mt-1">Missing: {grading.missing.join(', ')}</div>
          <div className="text-xs text-slate-500 mt-1">Refine your query and submit again.</div>
        </div>
      )}
    </div>
  );
}
