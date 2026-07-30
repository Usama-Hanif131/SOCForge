import kql from './kql/index.js';
import spl from './spl.js';
import solarwinds from './solarwinds.js';

export const LESSON_TRACKS = [kql, spl, solarwinds];

export function getTrack(trackId) {
  return LESSON_TRACKS.find((t) => t.id === trackId);
}

export function getLesson(trackId, lessonId) {
  const track = getTrack(trackId);
  if (!track) return null;
  const lesson = track.lessons.find((l) => l.id === lessonId);
  return lesson ? { track, lesson } : null;
}

export function getAdjacentLessons(trackId, lessonId) {
  const track = getTrack(trackId);
  if (!track) return { prev: null, next: null };
  const idx = track.lessons.findIndex((l) => l.id === lessonId);
  return {
    prev: idx > 0 ? track.lessons[idx - 1] : null,
    next: idx >= 0 && idx < track.lessons.length - 1 ? track.lessons[idx + 1] : null,
  };
}
