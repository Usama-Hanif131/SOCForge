# CyberSOC Playground (MVP)

Interactive Detection Engineering & SOC Investigation practice platform.

## What's built (v1 + v2-in-progress scope)

- Vite + React + Tailwind, dark SOC-console theme
- Scenario Engine: renders any scenario from JSON data (`src/scenarios/*/scenario.json`)
- 3 fully authored scenarios: `password-spray` (beginner), `kerberoasting` (intermediate), `golden-ticket` (advanced, multi-stage)
- Investigation Console: zone-layered network topology, timeline, investigation notes, query editor, results panel, per-source log switching
- Rule-based Query Grading Engine (`src/lib/gradingEngine.js`) — checklist scoring across KQL, SPL, and SolarWinds-SQL, not LLM-dependent
- Simulated Query Engine (`src/lib/queryEngine.js`) — lightweight pattern matcher against static log JSON, recognizing all three supported query dialects (KQL pipes, SPL pipes, SQL-style SELECT/GROUP BY)
- Auto-generated Investigation Report with markdown export
- Local progress persistence via `localStorage` (no backend yet — by design for v1)
- Free-form Query Playground page for daily/weekly syntax practice

## Not yet built (see blueprint doc for phased plan)

- Detection Rule Builder module
- User accounts / server-side progress (backend)
- Sigma rule support, IOC Explorer, additional scenario categories
- Scenario library expansion beyond the initial 3 (Identity/Endpoint/Email categories)
- Subscription/payments layer

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL. Everything runs client-side; no backend/API keys required for v1.

## Adding a new scenario

1. Create `src/scenarios/<scenario-id>/scenario.json` following the schema used by the three existing scenarios.
2. Add corresponding log files under `src/scenarios/<scenario-id>/logs/`.
3. Register the imports in `src/scenarios/index.js` (both the scenario JSON and its log files).

No component or page code should need to change — the engine renders from data.

## Known simplifications (intentional, for MVP speed)

- `queryEngine.js` is a token/keyword matcher, not a real KQL/SPL parser. It's honest about this in its own comments — it's good enough to require real reasoning about fields and logic from the user, without the cost of building a full query language interpreter.
- Grading is checklist-based (which required fields/logic were present), not exact-match — mirrors the "Good detection / You missed: X" feedback pattern from the original product design.
