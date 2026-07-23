// Detection Builder registry.
// Same data-driven pattern as src/scenarios/index.js: each detection challenge
// is a self-contained JSON file. Adding a new one means adding a new folder +
// one line below — no page/component code needs to change.

import powershellEncodedCommand from './powershell-encoded-command/detection.json';
import passTheHash from './pass-the-hash/detection.json';

export const DETECTIONS = [powershellEncodedCommand, passTheHash];

export function getDetection(id) {
  return DETECTIONS.find((d) => d.id === id);
}
