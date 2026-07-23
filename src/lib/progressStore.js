// v1 progress persistence: browser localStorage only.
// v2 replaces this module's internals with API calls to a real backend once
// accounts exist — callers (components) should not need to change.

function makeStore(storageKey) {
  function readAll() {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || {};
    } catch {
      return {};
    }
  }
  function writeAll(data) {
    localStorage.setItem(storageKey, JSON.stringify(data));
  }
  return { readAll, writeAll };
}

const scenarioStore = makeStore('cybersoc_playground_progress_v1');
const detectionStore = makeStore('cybersoc_playground_detections_v1');

export function getProgress(scenarioId) {
  return scenarioStore.readAll()[scenarioId] || { status: 'not-started', bestScore: 0, attempts: 0 };
}

export function saveAttempt(scenarioId, { score, verdict, query, language, flagCorrect }) {
  const all = scenarioStore.readAll();
  const existing = all[scenarioId] || { status: 'not-started', bestScore: 0, attempts: 0, history: [] };
  const bestScore = Math.max(existing.bestScore, score);
  // Once a scenario has been fully solved, a later lower-scoring retry
  // shouldn't strip the "completed" badge the user already earned. For
  // scenarios with a flag requirement, "solved" means both the query and the
  // flag passed together on the same attempt, not either one independently.
  const solvedThisAttempt = verdict === 'detected' && flagCorrect !== false;
  const status = solvedThisAttempt || existing.status === 'completed' ? 'completed' : 'in-progress';

  all[scenarioId] = {
    ...existing,
    status,
    bestScore,
    attempts: (existing.attempts || 0) + 1,
    lastQuery: query,
    lastLanguage: language,
    lastScore: score,
    lastVerdict: verdict,
    lastFlagCorrect: flagCorrect,
    completedAt: status === 'completed' ? new Date().toISOString() : existing.completedAt,
    history: [...(existing.history || []), { score, verdict, flagCorrect, timestamp: new Date().toISOString() }],
  };
  scenarioStore.writeAll(all);
  return all[scenarioId];
}

export function getAllProgress() {
  return scenarioStore.readAll();
}

// Detection Builder portfolio: same shape/status semantics as scenario
// progress, plus which false-positive sample rows the user's rule actually
// flagged (their "FP notes"), so a saved detection reflects not just the
// grading score but whether it was ever tuned to avoid the known FPs.
export function getDetectionProgress(detectionId) {
  return detectionStore.readAll()[detectionId] || { status: 'not-started', bestScore: 0, attempts: 0 };
}

export function saveDetectionAttempt(detectionId, { score, verdict, query, language, flaggedFalsePositives }) {
  const all = detectionStore.readAll();
  const existing = all[detectionId] || { status: 'not-started', bestScore: 0, attempts: 0, history: [] };
  const bestScore = Math.max(existing.bestScore, score);
  const status = verdict === 'detected' || existing.status === 'completed' ? 'completed' : 'in-progress';

  all[detectionId] = {
    ...existing,
    status,
    bestScore,
    attempts: (existing.attempts || 0) + 1,
    lastQuery: query,
    lastLanguage: language,
    lastScore: score,
    lastVerdict: verdict,
    lastFlaggedFalsePositives: flaggedFalsePositives || [],
    completedAt: status === 'completed' ? new Date().toISOString() : existing.completedAt,
    history: [
      ...(existing.history || []),
      { score, verdict, flaggedFalsePositives: flaggedFalsePositives || [], timestamp: new Date().toISOString() },
    ],
  };
  detectionStore.writeAll(all);
  return all[detectionId];
}

export function getAllDetectionProgress() {
  return detectionStore.readAll();
}
