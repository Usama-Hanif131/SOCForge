import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getScenario, getAllLogsForScenario } from '../scenarios/index.js';
import { runQuery } from '../lib/queryEngine.js';
import { gradeQuery, checkFlag } from '../lib/gradingEngine.js';
import { saveAttempt } from '../lib/progressStore.js';
import NetworkMap from '../components/NetworkMap.jsx';
import Timeline from '../components/Timeline.jsx';
import InvestigationNotes from '../components/InvestigationNotes.jsx';
import QueryEditor from '../components/QueryEditor.jsx';
import ResultsPanel from '../components/ResultsPanel.jsx';
import ScenarioNotFound from '../components/ScenarioNotFound.jsx';
import IocLookupDock from '../components/IocLookupDock.jsx';

export default function Investigate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const scenario = getScenario(id);
  const allLogs = getAllLogsForScenario(id);

  const [language, setLanguage] = useState(scenario?.supported_languages[0] || 'kql');
  const [manualSource, setManualSource] = useState(scenario?.log_sources[0]);
  const [queryText, setQueryText] = useState('');
  const [result, setResult] = useState(null);
  const [grading, setGrading] = useState(null);
  const [hintIndex, setHintIndex] = useState(0);
  const [revealedHints, setRevealedHints] = useState([]);
  const [submitWarning, setSubmitWarning] = useState('');
  const [flagInput, setFlagInput] = useState('');
  const [flagStatus, setFlagStatus] = useState(null); // null | 'correct' | 'incorrect'

  if (!scenario) return <ScenarioNotFound scenarioId={id} />;

  // Scenarios with a real per-platform schema (see language_log_source in
  // scenario.json) tie the log source to whichever query language is active,
  // instead of letting them be picked independently — writing SPL against a
  // Sentinel-shaped table isn't a real workflow, so the two shouldn't be
  // decoupled. Scenarios without that mapping keep the old manual toggle.
  const activeSource = scenario.language_log_source ? scenario.language_log_source[language] : manualSource;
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

    const flagRequired = Boolean(scenario.flag);
    const flagOk = checkFlag(flagInput, scenario);
    setFlagStatus(flagRequired ? (flagOk ? 'correct' : 'incorrect') : null);

    saveAttempt(scenario.id, { score: g.score, verdict: g.verdict, query: queryText, language, flagCorrect: flagOk });
    if (g.verdict === 'detected' && flagOk) {
      navigate(`/scenarios/${scenario.id}/report`, { state: { grading: g, queryText, language, flagCorrect: flagOk } });
    }
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4">
      <IocLookupDock iocs={scenario.iocs} />
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-xs text-slate-500">Investigating</div>
          <h1 className="text-lg font-semibold text-slate-100">{scenario.title}</h1>
        </div>
        {scenario.writeup && (
          <Link
            to={`/scenarios/${scenario.id}/writeup`}
            title="Completely lost? See the full walkthrough and solution."
            className="text-xs text-slate-500 hover:text-signal-medium border border-base-700 hover:border-signal-medium/40 rounded-md px-2.5 py-1.5 mr-3 transition-colors shrink-0"
          >
            🆘 Completely lost? Full writeup
          </Link>
        )}
        {scenario.language_log_source ? (
          <div className="text-xs text-slate-500 font-mono text-right">
            Table: <span className="text-slate-300">{scenario.language_table_label?.[language] || activeSource}</span>
          </div>
        ) : scenario.log_sources.length > 1 ? (
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500 mr-1">Log source:</span>
            {scenario.log_sources.map((src) => (
              <button
                key={src}
                onClick={() => setManualSource(src)}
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

      {scenario.flag && (
        <div className="mt-3 p-3 rounded-lg border border-base-700 bg-base-900 flex items-center gap-3">
          <div className="text-xs text-slate-500 shrink-0">
            Case flag
            <div className="text-[10px] text-slate-600">Found in the logs, not guessed</div>
          </div>
          <input
            value={flagInput}
            onChange={(e) => {
              setFlagInput(e.target.value);
              if (flagStatus) setFlagStatus(null);
            }}
            placeholder="CSOC{...}"
            spellCheck={false}
            className={`flex-1 bg-base-950 border rounded-md px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-accent ${
              flagStatus === 'incorrect' ? 'border-signal-critical/60' : flagStatus === 'correct' ? 'border-signal-resolved/60' : 'border-base-600'
            }`}
          />
          {flagStatus === 'correct' && <span className="text-xs text-signal-resolved shrink-0">✔ Correct</span>}
          {flagStatus === 'incorrect' && <span className="text-xs text-signal-critical shrink-0">✘ Not quite</span>}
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

      {scenario.flag && grading && grading.verdict === 'detected' && flagStatus !== 'correct' && (
        <div className="mt-3 p-4 rounded-lg border border-signal-high/30 bg-signal-high/10 text-xs text-signal-high">
          Detection query confirmed — but the case flag above is missing or incorrect. Find it in the logs and
          submit it to close out this investigation.
        </div>
      )}
    </div>
  );
}
