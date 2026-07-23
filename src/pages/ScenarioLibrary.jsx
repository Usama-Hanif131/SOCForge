import { useState, useMemo } from 'react';
import { SCENARIOS } from '../scenarios/index.js';
import ScenarioCard from '../components/ScenarioCard.jsx';

const DIFFICULTIES = ['all', 'beginner', 'intermediate', 'advanced', 'expert'];

export default function ScenarioLibrary() {
  const [difficulty, setDifficulty] = useState('all');

  const filtered = useMemo(
    () => SCENARIOS.filter((s) => difficulty === 'all' || s.difficulty === difficulty),
    [difficulty]
  );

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

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
        {filtered.map((s) => (
          <ScenarioCard key={s.id} scenario={s} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-sm text-slate-500 mt-8">No scenarios match this filter yet.</div>
      )}
    </div>
  );
}
