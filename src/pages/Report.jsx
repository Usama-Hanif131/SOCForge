import { useParams, useLocation, Link } from 'react-router-dom';
import { getScenario } from '../scenarios/index.js';
import { getProgress } from '../lib/progressStore.js';
import { DifficultyBadge, MitreBadge } from '../components/Badges.jsx';
import ScenarioNotFound from '../components/ScenarioNotFound.jsx';

export default function Report() {
  const { id } = useParams();
  const location = useLocation();
  const scenario = getScenario(id);
  const progress = getProgress(id);

  if (!scenario) return <ScenarioNotFound scenarioId={id} />;

  const grading = location.state?.grading;
  const hasAttempt = Boolean(grading) || progress.status === 'completed';

  if (!hasAttempt) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-500 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
          NO REPORT ON FILE
        </div>
        <h1 className="text-xl font-semibold text-slate-100">No investigation report yet</h1>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          You haven't completed "{scenario.title}" yet — a report is generated automatically once
          your detection query reaches 100%.
        </p>
        <Link
          to={`/scenarios/${scenario.id}/investigate`}
          className="inline-block mt-6 px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
        >
          Start Investigating →
        </Link>
      </div>
    );
  }

  const queryText = location.state?.queryText || progress.lastQuery;
  const language = location.state?.language || progress.lastLanguage;
  const reference = scenario.expected_detection.reference_query[language] || '';

  function downloadMarkdown() {
    const md = `# Investigation Report: ${scenario.title}

**Difficulty:** ${scenario.difficulty}
**MITRE ATT&CK:** ${scenario.mitre.map((m) => `${m.technique} (${m.name})`).join(', ')}
**Score:** ${grading?.score ?? progress.lastScore}%

## Executive Summary
${scenario.briefing}

## Timeline
${scenario.timeline.map((t) => `- **${t.time}** — ${t.label}`).join('\n')}

${scenario.flag ? `## Case Flag\nCaptured: ${scenario.flag}\n` : ''}
## Indicators of Compromise
${scenario.iocs.map((i) => `- ${i.type}: ${i.value}`).join('\n')}

## Your Detection Query (${language?.toUpperCase()})
\`\`\`
${queryText || '(not captured)'}
\`\`\`

## Reference Query
\`\`\`
${reference}
\`\`\`

## Learning Outcomes
${scenario.learning_outcomes.map((o) => `- ${o}`).join('\n')}
${scenario.writeup ? `
## Full Writeup

### Overview
${scenario.writeup.overview}

### Attacker Narrative
${scenario.writeup.attacker_narrative.map((p, i) => `${i + 1}. ${p}`).join('\n')}

### Investigation Walkthrough
${scenario.writeup.investigation_walkthrough.map((s) => `- **${s.step}** — ${s.detail}`).join('\n')}

### Why It Works
${scenario.writeup.why_it_works}
${scenario.writeup.common_mistakes ? `
### Common Mistakes
${scenario.writeup.common_mistakes.map((m) => `- ${m}`).join('\n')}
` : ''}
### Remediation Checklist
${scenario.writeup.remediation.map((r) => `- [ ] ${r}`).join('\n')}

### Detection Engineering Notes
${scenario.writeup.detection_engineering_notes}
` : ''}`;
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scenario.id}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <Link to="/scenarios" className="text-xs text-slate-500 hover:text-slate-300">← Back to library</Link>

      <div className="mt-4 flex items-center gap-2">
        <DifficultyBadge difficulty={scenario.difficulty} />
        {scenario.mitre.map((m) => (
          <MitreBadge key={m.technique} technique={m.technique} name={m.name} />
        ))}
        <span className="ml-auto text-sm font-semibold text-signal-resolved">
          {grading?.score ?? progress.lastScore ?? 0}% detection
        </span>
      </div>

      <h1 className="text-2xl font-semibold text-slate-100 mt-3">Investigation Report</h1>
      <div className="text-sm text-slate-500">{scenario.title}</div>

      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Executive Summary</h2>
        <p className="text-sm text-slate-300 leading-relaxed">{scenario.briefing}</p>
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Timeline</h2>
        <ul className="space-y-1 text-sm text-slate-300">
          {scenario.timeline.map((t, i) => (
            <li key={i}><span className="font-mono text-accent text-xs mr-2">{t.time}</span>{t.label}</li>
          ))}
        </ul>
      </section>

      {scenario.flag && (
        <section className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Case Flag</h2>
          <div className="text-xs font-mono text-signal-resolved bg-signal-resolved/10 border border-signal-resolved/30 rounded px-2 py-1 inline-block">
            ✔ Captured: {scenario.flag}
          </div>
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Indicators of Compromise</h2>
        <ul className="space-y-1">
          {scenario.iocs.map((ioc, i) => (
            <li key={i} className="text-xs font-mono text-slate-300 bg-base-900 border border-base-700 rounded px-2 py-1 inline-block mr-2">
              {ioc.type}: {ioc.value}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Your Query vs. Reference</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <div className="text-xs text-slate-500 mb-1">Yours</div>
            <pre className="text-xs font-mono bg-base-900 border border-base-700 rounded-lg p-3 overflow-x-auto text-slate-300">{queryText || '—'}</pre>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-1">Reference</div>
            <pre className="text-xs font-mono bg-base-900 border border-base-700 rounded-lg p-3 overflow-x-auto text-slate-300">{reference}</pre>
          </div>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Lessons Learned</h2>
        <ul className="space-y-1.5">
          {scenario.learning_outcomes.map((o, i) => (
            <li key={i} className="text-sm text-slate-400 flex gap-2"><span className="text-accent">→</span>{o}</li>
          ))}
        </ul>
      </section>

      <div className="mt-8 flex items-center gap-3">
        <button
          onClick={downloadMarkdown}
          className="px-5 py-2.5 rounded-md bg-accent text-base-950 font-medium text-sm hover:bg-accent/90 transition-colors"
        >
          Download Report (.md)
        </button>
        {scenario.writeup && (
          <Link
            to={`/scenarios/${scenario.id}/writeup`}
            className="px-5 py-2.5 rounded-md border border-base-600 text-slate-300 font-medium text-sm hover:bg-base-800 transition-colors"
          >
            📖 View Full Writeup
          </Link>
        )}
      </div>
    </div>
  );
}
