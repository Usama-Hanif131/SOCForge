import { useState, useMemo } from 'react';
import { SCENARIOS } from '../scenarios/index.js';
import ScenarioCard from '../components/ScenarioCard.jsx';

const DIFFICULTIES = ['all', 'beginner', 'intermediate', 'advanced', 'expert'];

// Display grouping for the scenario library. Order here also controls the
// order sections render in — categories not listed fall back to their raw
// JSON value via CATEGORY_LABELS' default in the render below.
const CATEGORY_SECTIONS = [
  { key: 'email', label: 'Email', description: 'Phishing links, malicious attachments, and BEC-style campaigns.' },
  { key: 'identity', label: 'Active Directory', description: 'Brute force, password spray, Kerberos abuse, and ticket forgery.' },
  { key: 'endpoint', label: 'Endpoint', description: 'Process execution, LOLBins, and host-based persistence.' },
  { key: 'cloud', label: 'Cloud', description: 'Identity and access abuse in cloud/SaaS environments.' },
  { key: 'network', label: 'Network', description: 'Scanning, tunneling, and lateral movement over the wire.' },
  { key: 'ransomware', label: 'Ransomware', description: 'Multi-stage attacks from initial access through encryption.' },
];

export default function ScenarioLibrary() {
  const [difficulty, setDifficulty] = useState('all');

  const filtered = useMemo(
    () => SCENARIOS.filter((s) => difficulty === 'all' || s.difficulty === difficulty),
    [difficulty]
  );

  const sections = useMemo(() => {
    const known = CATEGORY_SECTIONS.map((section) => ({
      ...section,
      scenarios: filtered.filter((s) => s.category === section.key),
    }));
    const knownKeys = new Set(CATEGORY_SECTIONS.map((s) => s.key));
    const leftover = filtered.filter((s) => !knownKeys.has(s.category));
    const extraCategories = [...new Set(leftover.map((s) => s.category))].map((key) => ({
      key,
      label: key,
      description: '',
      scenarios: leftover.filter((s) => s.category === key),
    }));
    return [...known, ...extraCategories].filter((section) => section.scenarios.length > 0);
  }, [filtered]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold text-slate-100">Scenario Library</h1>
      <p className="text-sm text-slate-500 mt-1">Choose an investigation to begin practicing.</p>

      <div className="flex gap-2 mt-6">
        {DIFFICULTIES.map((d) => (
          <button
            key={d}
            onClick={() => setDifficulty(d)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize border transition-colors ${
              difficulty === d
                ? 'bg-accent text-base-950 border-accent'
                : 'border-base-600 text-slate-400 hover:text-slate-200'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-10">
        {sections.map((section) => (
          <div key={section.key}>
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                {section.label}
                <span className="ml-2 text-slate-600 font-normal normal-case">
                  {section.scenarios.length} scenario{section.scenarios.length === 1 ? '' : 's'}
                </span>
              </h2>
            </div>
            {section.description && <p className="text-xs text-slate-500 mt-1">{section.description}</p>}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-3">
              {section.scenarios.map((s) => (
                <ScenarioCard key={s.id} scenario={s} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-sm text-slate-500 mt-8">No scenarios match this filter yet.</div>
      )}
    </div>
  );
}
