import { useParams, Link } from 'react-router-dom';
import { getScenario } from '../scenarios/index.js';
import { DifficultyBadge, MitreBadge } from '../components/Badges.jsx';
import ScenarioNotFound from '../components/ScenarioNotFound.jsx';

const LANGUAGE_LABELS = {
  kql: 'KQL',
  spl: 'SPL',
  solarwinds: 'SolarWinds',
};

function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">{title}</h2>
      {children}
    </section>
  );
}

export default function ScenarioWriteup() {
  const { id } = useParams();
  const scenario = getScenario(id);

  if (!scenario) return <ScenarioNotFound scenarioId={id} />;

  const writeup = scenario.writeup;

  if (!writeup) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-500 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
          NO WRITEUP ON FILE
        </div>
        <h1 className="text-xl font-semibold text-slate-100">No writeup available yet</h1>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          This scenario doesn't have a detailed writeup published yet.
        </p>
        <Link
          to={`/scenarios/${scenario.id}`}
          className="inline-block mt-6 px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
        >
          ← Back to briefing
        </Link>
      </div>
    );
  }

  const reference = scenario.expected_detection.reference_query;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between">
        <Link to={`/scenarios/${scenario.id}`} className="text-xs text-slate-500 hover:text-slate-300">← Back to briefing</Link>
        <Link to={`/scenarios/${scenario.id}/investigate`} className="text-xs text-slate-500 hover:text-slate-300">Go to investigation →</Link>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <DifficultyBadge difficulty={scenario.difficulty} />
        {scenario.mitre.map((m) => (
          <MitreBadge key={m.technique} technique={m.technique} name={m.name} />
        ))}
      </div>

      <div className="mt-3 inline-flex items-center gap-2 text-xs font-mono text-signal-medium bg-signal-medium/10 border border-signal-medium/30 rounded px-2 py-1">
        ⚠ FULL SPOILER — this page contains the complete solution and analysis
      </div>

      <h1 className="text-2xl font-semibold text-slate-100 mt-3">Full Writeup</h1>
      <div className="text-sm text-slate-500">{scenario.title}</div>

      <Section title="Overview">
        <p className="text-sm text-slate-300 leading-relaxed">{writeup.overview}</p>
      </Section>

      <Section title="Attacker Narrative">
        <ol className="space-y-3">
          {writeup.attacker_narrative.map((p, i) => (
            <li key={i} className="text-sm text-slate-300 leading-relaxed flex gap-3">
              <span className="text-accent font-mono text-xs shrink-0 mt-0.5">{i + 1}.</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Investigation Walkthrough">
        <ol className="space-y-4">
          {writeup.investigation_walkthrough.map((s, i) => (
            <li key={i} className="rounded-lg border border-base-700 bg-base-900 p-3">
              <div className="text-sm font-medium text-slate-200">{s.step}</div>
              <div className="text-sm text-slate-400 mt-1 leading-relaxed">{s.detail}</div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Reference Query Breakdown">
        <div className="space-y-4">
          {scenario.supported_languages.map((lang) => (
            <div key={lang} className="rounded-lg border border-base-700 bg-base-900 overflow-hidden">
              <div className="px-3 py-1.5 text-xs font-mono text-accent border-b border-base-700 bg-base-800">
                {LANGUAGE_LABELS[lang] || lang}
              </div>
              <pre className="text-xs font-mono p-3 overflow-x-auto text-slate-300 whitespace-pre-wrap">{reference[lang]}</pre>
              {writeup.query_breakdown?.[lang] && (
                <p className="text-sm text-slate-400 leading-relaxed p-3 pt-0">{writeup.query_breakdown[lang]}</p>
              )}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Why It Works">
        <p className="text-sm text-slate-300 leading-relaxed">{writeup.why_it_works}</p>
      </Section>

      {writeup.common_mistakes?.length > 0 && (
        <Section title="Common Mistakes">
          <ul className="space-y-1.5">
            {writeup.common_mistakes.map((m, i) => (
              <li key={i} className="text-sm text-slate-400 flex gap-2"><span className="text-signal-high">✘</span>{m}</li>
            ))}
          </ul>
        </Section>
      )}

      {writeup.remediation?.length > 0 && (
        <Section title="Remediation Checklist">
          <ul className="space-y-1.5">
            {writeup.remediation.map((r, i) => (
              <li key={i} className="text-sm text-slate-300 flex gap-2"><span className="text-signal-resolved">✔</span>{r}</li>
            ))}
          </ul>
        </Section>
      )}

      {writeup.detection_engineering_notes && (
        <Section title="Detection Engineering Notes">
          <p className="text-sm text-slate-300 leading-relaxed">{writeup.detection_engineering_notes}</p>
        </Section>
      )}

      <div className="mt-10 flex gap-3">
        <Link
          to={`/scenarios/${scenario.id}/investigate`}
          className="inline-block px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
        >
          Continue Investigating →
        </Link>
        <Link
          to="/scenarios"
          className="inline-block px-5 py-2.5 rounded-md border border-base-600 text-slate-300 font-medium text-sm hover:bg-base-800 transition-colors"
        >
          Back to Library
        </Link>
      </div>
    </div>
  );
}
