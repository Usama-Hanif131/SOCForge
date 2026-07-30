// Lesson exercise grading.
//
// Mirrors the honest, lightweight approach in gradingEngine.js: this is not a
// real query-language parser, just a checklist of pattern checks against the
// submitted query text, plus a live run through the same query engine the
// scenarios use so the exercise's results preview is real and reactive.
//
// Unlike scenario labs (which hand runQuery() a fixed, curated log fixture),
// lesson exercises run against the centralized Sentinel/Defender table
// registry (see data/sentinel/index.js) via runQueryAgainstTables — the
// table an exercise's results come from is whatever table name the student
// actually typed, resolved dynamically, not a hardcoded array pinned to the
// exercise.
import { runQueryAgainstTables } from './queryEngine.js';
import { SENTINEL_TABLES } from '../data/sentinel/index.js';

export function checkExercise(queryText, exercise) {
  const trimmed = (queryText || '').trim();
  const result = runQueryAgainstTables(queryText, SENTINEL_TABLES);

  if (!trimmed) {
    return {
      attempted: false,
      passed: false,
      score: 0,
      checks: exercise.checks.map((c) => ({ label: c.label, found: false })),
      result,
    };
  }

  const lower = trimmed.toLowerCase();
  const checks = exercise.checks.map((c) => ({ label: c.label, found: Boolean(c.test(lower)) }));
  const foundCount = checks.filter((c) => c.found).length;
  const score = checks.length ? Math.round((foundCount / checks.length) * 100) : 0;

  return {
    attempted: true,
    passed: score === 100,
    score,
    checks,
    result,
  };
}
