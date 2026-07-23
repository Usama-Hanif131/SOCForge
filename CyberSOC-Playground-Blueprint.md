# CyberSOC Playground
### Interactive Detection Engineering & SOC Investigation Platform
**Tagline:** Learn. Investigate. Detect. Respond.

> Positioning: Hack The Box + Microsoft Sentinel + Splunk + Blue Team Labs — but focused entirely on **detection and investigation**, not exploitation. This is a design blueprint only. No implementation code should be written until this document is approved.

---

## 1. Product Vision

**Vision statement:** A practice platform where SOC analysts, detection engineers, and blue team learners investigate realistic, data-driven attack scenarios — writing real KQL, SPL, and SolarWinds queries against simulated (but authentic-looking) logs — to build and maintain hands-on detection skills over time.

**Problem it solves:**
- Query languages (KQL/SPL) are perishable skills — analysts lose fluency without regular practice.
- Existing platforms (HTB, THM) train offense/exploitation, not detection/investigation.
- Enterprise SOC tools (Sentinel, Splunk) aren't accessible for personal practice without a lab/license.
- There's no "LeetCode for detection engineering."

**Primary use cases:**
1. Personal recurring practice (the founder's own monthly skill maintenance).
2. Portfolio centerpiece for job-seeking SOC/detection analysts.
3. (Later) Paid subscription product for individuals and SOC teams.

**Scope for v1:** Web app, single-player, static-but-data-driven scenarios, 3 query languages, no real backend query execution engine initially (pattern-matching validation, not a live SIEM).

**Out of scope for v1:** Multiplayer/competitive mode, live infrastructure/VMs, real exploitation labs, community scenario submission, payments.

---

## 2. User Personas

| Persona | Goal | Key Need |
|---|---|---|
| SOC L1 Analyst | Get faster/more accurate at triage | Guided scenarios, hints, feedback |
| SOC L2 Analyst | Practice complex, multi-stage investigations | Timeline correlation, pivoting |
| Detection Engineer | Practice writing/tuning detection rules | Detection Builder, false-positive tuning |
| Blue Team Learner / Student | Learn fundamentals of SOC workflows | Beginner scenarios, explanations, glossary |
| Founder (you) | Recurring practice across KQL/SPL/SolarWinds | Spaced repetition, progress tracking, varied scenario pool |
| Recruiter / Portfolio Visitor | Assess your skill quickly | Public demo mode, polished UI, sample reports |

---

## 3. Functional Requirements

- Scenario library browsable by difficulty, category, MITRE tactic, and query language.
- Each scenario provides: description, objectives, network topology, initial alert, simulated logs (multi-source), timeline, hints (progressive), expected detections, solution, and MITRE ATT&CK mapping.
- Query playground supporting KQL, SPL, and SolarWinds syntax with syntax highlighting.
- Automated grading of submitted queries against expected detection logic (not exact string match — checks for required fields/filters/logic).
- Investigation notebook for user notes, IOC tagging, evidence collection.
- Auto-generated end-of-scenario report (executive summary, technical summary, MITRE mapping, IOCs, timeline, recommendations).
- Detection Builder: user writes a detection rule for a given attack + available log sources, gets graded.
- Progress tracking per user (completed scenarios, scores, time-to-detect).

## 4. Non-Functional Requirements

- Must run entirely client-reachable (no dependency on a live enterprise SIEM).
- Scenario content must be swappable/extensible without app redeploys (data-driven).
- Response time for query grading < 1s (client-side or lightweight backend logic, not LLM-dependent for core grading).
- Realistic-looking logs (correct field names/formats per platform) without using any real breach data.
- Accessible (WCAG AA minimum) and responsive down to tablet width (SOC console UIs are inherently dense — mobile is explicitly deprioritized).
- Secure by default: no real credentials, no real IPs/hostnames tied to actual infrastructure, sandboxed query execution (no real code execution — pattern-based grading only).

---

## 5. Feature Prioritization

### MVP (v1) — build first, prove the concept
- 3–5 scenarios only, one per difficulty tier (Beginner → Expert), covering: Password Spray, Suspicious PowerShell, Kerberoasting, Golden Ticket, one Advanced/multi-stage.
- KQL only (add SPL/SolarWinds in v2 — validates the model before tripling content work).
- Static network diagram + timeline + log viewer.
- Progressive hints.
- Basic query grading (keyword/field/logic checklist, not full parsing).
- Auto-generated report at the end.
- No accounts yet — local (browser) progress storage only.

### v2
- SPL + SolarWinds query language support (same scenarios, new language tabs).
- Detection Builder module.
- User accounts + persistent progress (needed before any subscription work).
- Expand to ~15 scenarios across Identity, Endpoint, Email categories.

### v3
- Sigma rule support, false-positive tuning exercises.
- IOC Explorer, richer investigation notebook.
- 30+ scenarios, Cloud and Ransomware categories added.

### v4 (subscription-ready, separate future effort)
- Payments, tiered access, org/team seats, leaderboards, certificates.
- Procedural log generation (randomized variants of scenarios for replayability).

### v5+
- AI investigation assistant, community-submitted scenarios, scenario builder tool.

---

## 6. System Architecture

```
                        ┌─────────────────────────┐
                        │        Frontend          │
                        │  React + Tailwind (SPA)  │
                        └────────────┬─────────────┘
                                     │
                 ┌───────────────────┼───────────────────┐
                 │                   │                   │
        ┌────────▼───────┐ ┌─────────▼────────┐ ┌────────▼────────┐
        │ Scenario Engine │ │  Query Grading    │ │ Report Generator │
        │ (renders any    │ │  Engine (rule-    │ │ (templated       │
        │ scenario from   │ │  based checker,   │ │ markdown/PDF)    │
        │ JSON data)      │ │  per language)     │ │                  │
        └────────┬───────┘ └─────────┬────────┘ └────────┬────────┘
                 │                   │                   │
                 └───────────────────┼───────────────────┘
                                     │
                        ┌────────────▼─────────────┐
                        │   Scenario Data Layer      │
                        │  /scenarios/*/scenario.json│
                        │  /scenarios/*/logs/*.json  │
                        └────────────┬─────────────┘
                                     │
                        ┌────────────▼─────────────┐
                        │  (v2+) Backend / DB        │
                        │  User accounts, progress,  │
                        │  scores (Postgres)         │
                        └───────────────────────────┘
```

**v1 note:** Everything except "User accounts/progress" can run as a fully static frontend app (scenarios as JSON bundled or fetched, grading logic runs client-side). This dramatically simplifies MVP hosting — no backend needed until v2.

---

## 7. Information Architecture (Sitemap)

```
/                          Landing / Dashboard
/scenarios                 Scenario Library (filter: difficulty, category, MITRE, language)
/scenarios/:id             Scenario Detail (briefing screen before starting)
/scenarios/:id/investigate Investigation Console (main workspace)
/scenarios/:id/report      Generated Report (post-completion)
/playground                Free-form query playground (no scenario, just practice syntax)
/progress                  User progress dashboard (v2+, needs accounts)
/about                     Project story / portfolio framing
```

---

## 8. Page-by-Page Breakdown

### Dashboard (`/`)
- Hero: tagline + "Start Investigating" CTA
- Difficulty tier cards (Beginner/Intermediate/Advanced/Expert) with scenario counts
- Recently added scenarios
- (v2+) Your progress summary

### Scenario Library (`/scenarios`)
- Filter sidebar: Difficulty, Category (Identity/Endpoint/Email/Cloud/Network/Ransomware), MITRE Tactic, Query Language
- Scenario cards: name, difficulty badge, MITRE ID, estimated time, log sources involved, status (not started/in progress/completed)

### Scenario Detail / Briefing (`/scenarios/:id`)
- Scenario name, difficulty, MITRE mapping, estimated time
- Narrative briefing ("You're a SOC analyst. An alert has fired...")
- Log sources available, network scope preview
- "Begin Investigation" CTA

### Investigation Console (`/scenarios/:id/investigate`) — the core screen
Three-pane layout:

```
┌───────────────┬───────────────────────────┬───────────────┐
│ NETWORK MAP    │      TIMELINE (center)     │ INVESTIGATION │
│ (left, ~20%)   │                            │ NOTES (right, │
│                │  09:13 User login          │  ~25%)        │
│ DC01 10.10.10.5│  09:16 PowerShell launched │               │
│ FILE01 .10.8   │  09:18 LDAP query          │ Severity: —   │
│ WS-01  .10.15  │  09:21 TGS Requests        │ Assets: []    │
│ WS-02  .10.20  │  09:23 Abnormal tickets    │ Users: []     │
│ ATTACKER .20.5 │  09:27 Hash extraction     │ MITRE: []     │
│                │                            │ IOCs: []      │
├───────────────┴───────────────────────────┴───────────────┤
│  QUERY EDITOR   [ KQL | SPL | SolarWinds ]                  │
│  DeviceProcessEvents | where ...                             │
│  [Run Query]                    [Get Hint]  [Submit Findings]│
├───────────────────────────────────────────────────────────┤
│  RESULTS PANEL (simulated log rows matching/not matching)    │
└───────────────────────────────────────────────────────────┘
```

- Clicking a network node reveals host details (hostname, IP, user, OS, open ports).
- Query language tabs switch syntax only — underlying scenario/data stays identical.
- Results panel shows log rows returned by the (simulated) query.
- Hint button reveals progressive hints (never the full answer first).
- "Submit Findings" triggers grading against expected detection checklist.

### Report (`/scenarios/:id/report`)
- Executive Summary / Technical Summary tabs
- Timeline recap, IOC list, MITRE mapping
- The detection query (yours vs. the reference solution, diffed conceptually)
- Score, time taken, lessons learned
- Downloadable as PDF/Markdown

### Playground (`/playground`)
- No scenario context — just a query editor + sample dataset to freely practice syntax, useful for daily/weekly warm-up practice (matches your personal use case).

---

## 9. User Journey Map (example: Kerberoasting scenario)

1. User lands on Dashboard → clicks "Intermediate" tier.
2. Browses Scenario Library → selects "Kerberoasting."
3. Reads briefing, sees MITRE T1558.003, estimated 45 min → clicks "Begin Investigation."
4. Investigation Console loads: network map shows DC01, WS-01, Attacker host.
5. User reviews initial alert + timeline, explores hosts on the network map.
6. User selects KQL tab, writes a query against `SecurityEvent` to find abnormal TGS requests (Event ID 4769).
7. Runs query → results panel shows matching/non-matching rows.
8. Gets stuck → requests Hint 1 ("Look at ticket encryption type") → refines query.
9. Submits findings → grading engine checks: did they filter on encryption type 0x17, identify the requesting user, flag abnormal ticket volume?
10. Report generated → score shown, correct reference query shown for comparison, MITRE mapping confirmed.
11. Report downloadable; scenario marked "Completed" in library.

---

## 10. Scenario Flow Diagram (engine logic)

```
Load scenario.json
       │
       ▼
Render briefing screen
       │
       ▼
User clicks "Begin"
       │
       ▼
Load network.json + logs/*.json + timeline.json
       │
       ▼
Render Investigation Console (map, timeline, notes, query editor)
       │
       ▼
User writes query → Query Engine parses against active language schema
       │
       ▼
Grading Engine: match query intent vs expected_detection[] checklist
       │
       ├── Partial match → show partial feedback, allow retry
       ├── Stuck / no progress → offer next hint
       └── Full match → unlock "Submit Findings"
       │
       ▼
Generate Report from scenario.json + user's query + user's notes
       │
       ▼
Save completion state (localStorage v1 / DB v2+)
```

---

## 11. Scenario Data Model (JSON Schema)

Each scenario lives in its own folder: `/scenarios/kerberoasting/`

```json
{
  "id": "kerberoasting",
  "title": "Kerberoasting Attack",
  "difficulty": "intermediate",
  "category": "identity",
  "mitre": [{ "tactic": "Credential Access", "technique": "T1558.003", "name": "Kerberoasting" }],
  "estimated_minutes": 45,
  "log_sources": ["windows_security", "sentinel", "splunk"],
  "supported_languages": ["kql", "spl", "solarwinds"],
  "briefing": "An alert fired for abnormal Kerberos ticket requests originating from WS-01...",
  "network": { "ref": "network.json" },
  "timeline": { "ref": "timeline.json" },
  "logs": {
    "windows_security": "logs/windows_security.json",
    "sentinel": "logs/sentinel.json",
    "splunk": "logs/splunk.json"
  },
  "expected_detection": {
    "required_fields": ["EventID:4769", "TicketEncryptionType:0x17", "RequestingUser"],
    "required_logic": ["filter_by_encryption_type", "group_by_user", "threshold_abnormal_volume"],
    "reference_query": {
      "kql": "SecurityEvent | where EventID == 4769 and TicketEncryptionType == '0x17' | summarize count() by TargetUserName",
      "spl": "index=windows EventCode=4769 TicketEncryptionType=0x17 | stats count by TargetUserName",
      "solarwinds": "..."
    }
  },
  "hints": [
    "Look at Kerberos service ticket requests (Event ID 4769).",
    "Check the ticket encryption type field.",
    "Group by requesting user to find abnormal volume."
  ],
  "iocs": [{ "type": "user", "value": "svc_backup" }, { "type": "host", "value": "WS-01" }],
  "learning_outcomes": [
    "Identify Kerberoasting via abnormal TGS request patterns.",
    "Understand RC4 (0x17) encryption downgrade as a red flag."
  ]
}
```

**Folder convention:**
```
/scenarios/
  kerberoasting/
    scenario.json
    network.json
    timeline.json
    logs/
      windows_security.json
      sentinel.json
      splunk.json
      solarwinds.json
```

**Naming convention:** lowercase-kebab-case for scenario IDs and folders (`golden-ticket`, `password-spray`, `email-phishing-bec`).

---

## 12. Log Data Model (example: Windows Security log entry)

```json
{
  "timestamp": "2026-07-21T09:23:11Z",
  "event_id": 4769,
  "source_host": "DC01",
  "source_ip": "10.10.10.5",
  "target_user": "svc_backup",
  "requesting_host": "WS-01",
  "requesting_ip": "10.10.10.15",
  "ticket_encryption_type": "0x17",
  "service_name": "MSSQLSvc/db01.corp.local",
  "raw": "Microsoft-Windows-Security-Auditing: A Kerberos service ticket was requested..."
}
```
Each platform (Sentinel/Splunk/SolarWinds) gets its own field-name mapping of the same underlying event, so the query-language tabs feel authentic to each tool without maintaining separate scenario logic.

---

## 13. Query Engine Design

- **Not a live SIEM.** No arbitrary code execution. The "query" is parsed for structural intent (field filters, aggregations, thresholds) against `expected_detection.required_fields` / `required_logic`.
- Approach: simple tokenizer + rule matcher per language (regex/keyword-based for MVP; consider a proper small parser in v2 if grading needs get more sophisticated).
- Grading returns partial credit: which required elements were found, which are missing — mirrors the "Good detection / You missed: X" feedback pattern from your original idea.
- Results panel simulates "query execution" by filtering the static log JSON client-side based on recognized filters (best-effort — doesn't need to be a full query language interpreter for MVP).

---

## 14. Investigation & Detection Engineering Workflow

Investigation workflow (per scenario): Alert → Explore network/hosts → Review logs/timeline → Formulate hypothesis → Write query → Validate → Identify IOCs → Map to MITRE → Decide response action → Submit → Report.

Detection Engineering workflow (Detection Builder module, v2+): Given an attack technique + available log sources → user writes a detection rule (KQL/SPL/Sigma) → engine grades against required logic → engine surfaces likely false-positive scenarios → user tunes the rule → final rule + FP notes saved to their portfolio of authored detections.

---

## 15. Design System

- **Theme:** Dark mode SOC console aesthetic (matches Sentinel/Splunk/CrowdStrike conventions analysts already know) with light mode as secondary.
- **Palette:** Deep navy/charcoal background; severity-coded accents — red (critical), amber (high), yellow (medium), blue (info/low), green (resolved/safe). Avoid copying any vendor's exact brand colors.
- **Typography:** Monospace (e.g., JetBrains Mono / Fira Code) for query editors and log data; clean sans-serif (e.g., Inter) for UI chrome and narrative text.
- **Icons:** Line-style security/network icons (host, shield, alert, ticket, terminal).
- **Animation:** Minimal — subtle transitions for panel loading, timeline reveal, and severity pulse on new alerts. No gratuitous motion; this is a professional tool, not a game.
- **Responsive strategy:** Optimized for desktop/laptop (SOC work is inherently a wide-screen, multi-pane task); tablet gets a stacked/collapsible-pane layout; mobile explicitly deprioritized for MVP (view-only report pages can still work on mobile).
- **Accessibility:** WCAG AA color contrast even within severity color-coding (pair color with icon/text label, not color alone); full keyboard navigation for query editor and panels; screen-reader labels for network map nodes.

---

## 16. Security Considerations

- No real breach data, no real company IPs/hostnames/domains — all synthetic (`corp.local`, RFC1918 ranges).
- Query "execution" is sandboxed pattern matching only — never `eval`, never real code execution against user input.
- If a backend is added (v2+), standard practices apply: parameterized queries, auth via a proven provider (not homegrown), rate limiting on grading endpoint.
- Be mindful that scenario content mirrors real attacker techniques (Mimikatz, Rubeus, Cobalt Strike) — this is fine for detection training (it's the same content in any blue-team course), but don't include actual malware binaries or working exploit code, only log artifacts and narrative descriptions.

---

## 17. Future AI Integration Opportunities (v5+, not MVP)

- AI-generated hint explanations tailored to what the user already tried.
- AI-assisted procedural scenario/log generation (to scale content faster than manual authoring).
- Natural-language "explain this log line" assistant.
- AI-graded free-text incident report quality (beyond the structured query grading).

---

## 18. Roadmap

```
v1  Static MVP — 3-5 scenarios, KQL only, client-side grading, no accounts
 ↓
v2  Multi-language (SPL, SolarWinds) + Detection Builder + accounts/progress DB
 ↓
v3  Sigma rules, IOC Explorer, ~30 scenarios, Cloud/Ransomware categories
 ↓
v4  Subscription infra: payments, tiers, leaderboards, certificates, procedural logs
 ↓
v5  AI investigation assistant, community scenario submissions, scenario builder tool
```

---

## 19. Development Plan — Phases & Milestones

### Phase 0 — Foundations (this document)
- [x] Product vision, personas, requirements
- [x] Architecture, data models, wireframes
- [ ] Your review/approval before any code is written

### Phase 1 — MVP Build (target: working demo)
- [ ] Scaffold frontend (React + Tailwind), folder structure, design tokens
- [ ] Build Scenario Engine that renders any scenario from JSON
- [ ] Author 3 scenarios fully (1 Beginner, 1 Intermediate, 1 Advanced): Password Spray, Kerberoasting, one multi-stage
- [ ] Build Investigation Console UI (network map, timeline, notes, query editor, results panel) — KQL only
- [ ] Build rule-based Query Grading Engine (KQL)
- [ ] Build Report Generator (on-screen + markdown export)
- [ ] Local progress persistence (localStorage)
- [ ] Deploy static demo

### Phase 2 — Multi-language + Accounts
- [ ] Add SPL and SolarWinds tabs to existing scenarios
- [ ] Build Detection Builder module
- [ ] Add backend (auth + Postgres) for real user accounts and progress
- [ ] Expand to ~15 scenarios (Identity, Endpoint, Email categories)

### Phase 3 — Depth & Breadth
- [ ] Sigma rule support + false-positive tuning exercises
- [ ] IOC Explorer, richer investigation notebook
- [ ] Expand to 30+ scenarios (add Cloud, Ransomware categories)
- [ ] Portfolio-ready polish pass (landing page, about/story page, live demo mode)

### Phase 4 — Subscription (separate future effort, not started now)
- [ ] Payments, tiers, org seats, leaderboards, certificates, procedural log variation

---

## 20. Master Checklist (from original planning session, consolidated)

**Vision & Personas**
- [x] Vision, audience, learning objectives, scope, roadmap, MVP defined
- [x] Personas defined (L1/L2 analyst, detection engineer, learner, recruiter)

**Core Features**
- [ ] Investigation Playground · [ ] KQL Playground · [ ] SPL Playground · [ ] SolarWinds Playground
- [ ] Detection Rule Builder · [ ] MITRE Mapping · [ ] Incident Timeline · [ ] Network Topology
- [ ] IOC Explorer · [ ] Investigation Notebook · [ ] Report Generator

**Architecture**
- [x] System architecture, folder structure, scenario/log JSON schema (this doc)
- [ ] Query engine implementation · [ ] State management approach chosen · [ ] Component tree drafted during build

**Scenario Categories (target 30-50 over time)**
- Identity: Kerberoasting, ASREP Roasting, Pass-the-Hash, Pass-the-Ticket, Golden/Silver Ticket, DCSync, DCShadow, GPO Abuse, Password Spray
- Endpoint: PowerShell/Encoded Commands, LOLBins, Registry Persistence, Scheduled Tasks, WMI, PsExec, Rundll32, Certutil, MSHTA
- Email: Phishing, BEC, Malicious Attachment, Macro Attack
- Cloud: Impossible Travel, OAuth Abuse, MFA Fatigue, Azure Privilege Escalation
- Network: DDoS, Port Scan, DNS Tunneling, SMB Lateral Movement
- Ransomware: Initial Access → Discovery → Lateral Movement → Encryption

**Logs per scenario:** Windows Security (4688/4624/4625/4768/4769/4776/4104/4103), Sysmon (1/3/7/10/11/13/22), DNS, Firewall, Defender, Sentinel, Splunk, SolarWinds

**Reports:** Executive Summary, Technical Report, IOC Report, MITRE Report, Timeline, Detection Rule, Lessons Learned

**Portfolio Integration (later):** Live demo, scenario count badge, supported-language badges, MITRE mapping showcase, sample report download

---

## 21. Immediate Next Step

Before any code: pick the **3 MVP scenarios** and I'll draft full `scenario.json` + log data for each (Password Spray, Kerberoasting, and one multi-stage Advanced scenario is a strong, demonstrable spread). Once those are approved, we scaffold the frontend around real data rather than placeholders.
