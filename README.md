# AuraGen — Self-Healing Adaptive UI Platform

AuraGen is a frontend-first prototype that demonstrates how a complex financial
application can offer an optional guided layout when users encounter interaction
friction. The frontend uses Next.js 16, React 18, TypeScript, and Tailwind CSS 3.
It works with local mock behavior by default and can optionally call a Flask API.

The incoming changes add two Flask implementations: one under `app/` at the
repository root and another under `backend/app/`. They overlap but are not
identical, and this README does not designate either as canonical. See
[Backend setup](#backend-setup-two-implementations) and
[API documentation](#api-documentation)
before choosing one to run.

---

## Features

### Frontend

- Validated three-section financial form with a shared in-memory draft.
- Consent-gated interaction signals and a configurable 0–100 prototype score.
- User-controlled adaptation to a Zod-validated wizard rendered from a fixed
  component registry; generated code is never executed.
- Wizard and one-question modes, review/edit, before/after comparison, and
  return to the original form with values preserved.
- Scripted `/demo` scenarios for normal, slow, repeated-click, validation-error,
  and high-load interactions.
- Session-only analytics charts and an aggregate before/after CSV export.
- Optional integration with a Flask service for adaptive UI, insights, and
  aggregate metrics.
- Temporary font-size, high-contrast, and theme accessibility preferences.

### Flask API capabilities

Both backend trees provide adaptive UI, insights, outcome reporting, aggregate
metrics, and a WebSocket endpoint. The implementations validate incoming
payloads and use rule-based layouts when an LLM provider is unavailable.
Provider configuration and other implementation details may differ; consult
the documentation alongside the selected tree. The frontend currently uses
the HTTP endpoints, not the WebSocket.

---

## 🚀 Tech Stack

| Domain | Technology | Purpose |
|---|---|---|
| **Frontend Framework** | Next.js 16 (App Router) | React application with client/server boundaries |
| **UI Library & Styling** | React 18, Tailwind CSS, Lucide Icons | Responsive design system tokens and accessible iconography |
| **Animation & Transitions**| Framer Motion | Smooth transitions between layouts and wizard steps |
| **Validation & Forms** | React Hook Form, Zod | Strict schema validation and form draft state management |
| **Frontend Testing** | Vitest, Playwright | Unit and cross-browser end-to-end integration tests |
| **Backend Framework** | Python 3, Flask, Flask-Sock | REST API and WebSocket gateway |
| **AI / LLM Providers** | Groq API, Anthropic Claude API | Contextual layout synthesis and UX insights |
| **Backend Testing** | Pytest | Comprehensive test suite for routes, schemas, and providers |
| **Storage & Limiting** | SQLite, In-Memory Rate Limiter | Anonymous metrics storage and abuse protection |

---

## 📂 Project Structure

```
c:\AuraGen/
├── src/                          # Next.js Frontend Application
│   ├── app/                      # App router pages & layouts
│   │   ├── page.tsx              # Product landing page
│   │   ├── dashboard/page.tsx    # Operations dashboard with session telemetry
│   │   ├── application/page.tsx  # Multi-section financial application
│   │   ├── simplified/page.tsx   # Guided adaptive wizard view
│   │   ├── analytics/page.tsx    # Friction telemetry & charts
│   │   └── demo/page.tsx         # Scripted interaction scenarios
│   ├── components/               # UI & layout component library
│   │   ├── accessibility/        # Accessibility controls
│   │   ├── adaptive/             # Dynamic UISpecRenderer
│   │   ├── form/                 # Form fields & validation components
│   │   ├── layout/               # Navbar, Sidebar, Footer, PageHeader
│   │   ├── telemetry/            # Consent banner, charts, cognitive indicators
│   │   └── ui/                   # Button, Card, Badge, ProgressBar
│   ├── contexts/                 # React contexts (AdaptiveUI, FormState, Telemetry, Accessibility)
│   ├── hooks/                    # useTelemetry, useCognitiveLoad
│   ├── services/                 # API & WebSocket client services
│   ├── types/                    # TypeScript interfaces & Zod schemas (form, ui-spec, friction)
│   └── utils/                    # Heuristic scoring, telemetry helpers, styling utilities
├── app/                          # Flask implementation at repository root
│   ├── __init__.py               # Flask application factory
│   ├── config.py                 # Configuration loader from environment variables
│   ├── schemas.py                # Request & response validation schemas
│   ├── layouts.py                # Built-in layout templates & friction cause analysis
│   ├── prompt.py                 # LLM prompts & JSON parsing utilities
│   ├── groq_provider.py          # Groq LLM integration
│   ├── claude_provider.py        # Anthropic Claude LLM integration
│   ├── providers.py              # Provider resolution (auto, groq, claude, rules)
│   ├── adaptive.py               # Adaptive UI selection controller
│   ├── insights.py               # Session insights generator
│   ├── routes.py                 # REST HTTP endpoints
│   ├── sockets.py                # WebSocket handler
│   ├── db.py                     # SQLite metrics storage
│   └── ratelimit.py              # Client IP rate limiter
├── tests/                        # Root backend tests and frontend E2E tests
├── docs/                         # Specifications & API Contract (api-contract.md)
├── requirements.txt              # Python dependencies
├── run.py                        # Backend application entry point
├── backend/                      # Second Flask implementation, docs, and tests
├── package.json                  # Frontend dependencies and scripts
└── tailwind.config.ts            # Tailwind design system configuration
```

---

## 🚦 Getting Started

### 1. Frontend Setup (Next.js)

```powershell
# Install frontend dependencies
npm ci

# Start the frontend development server
npm run dev
```

The frontend will run at [http://localhost:3000](http://localhost:3000).

### 2. Backend setup (two implementations)

The repository currently has two distinct Flask implementations and does not
select a canonical one. Choose only one for a local run; both default to port
4000 and a local SQLite database.

#### Root implementation (`app/`)

```powershell
# Run from the repository root
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python run.py
```

#### Nested implementation (`backend/app/`)

```powershell
# Run these commands from the backend directory
Set-Location backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python run.py
```

The backend server listens at [http://localhost:4000](http://localhost:4000).
The nested implementation has separate development requirements for its test
suite; see [backend/README.md](./backend/README.md).

### 3. Connecting Frontend to the Backend

By default, the frontend uses a local mock for adaptive UI and omits backend
insights and metrics. To connect it to the selected API, create or update
`.env.local` at the repository root:

```env
NEXT_PUBLIC_AURAGEN_API_BASE_URL=http://localhost:4000
```

Restart `npm run dev` to apply the environment change.

## Privacy and data boundaries

- Tracking is off until explicit consent. Opting out clears the in-memory event
  list and prevents further telemetry requests; pending dashboard requests are
  cancelled where possible.
- With consent and a configured backend, adaptive UI and insights requests send
  a 0–100 score and up to 500 event records containing only a type, timestamp,
  and optional duration in milliseconds. Outcome reports contain only the
  reason, mode, before score, and after score; metrics-summary requests have no
  telemetry body. Field IDs, descriptions, typed values, and personal or
  financial form data are omitted.
- Financial drafts stay in React memory and are not written to local storage or
  included in telemetry requests or exports.
- Dashboard application rows are illustrative; demo scenario signals are
  simulated. Backend aggregate metrics are fetched only when configured and
  consent is active.
- Session state is lost on a full page reload. Cognitive-load scores are
  prototype heuristics, not validated measures of cognitive state.
- UI specifications are Zod-validated and rendered through predefined
  controls; the frontend mock does not call an LLM.

## Optional Flask API integration

Set `NEXT_PUBLIC_AURAGEN_API_BASE_URL` to the chosen service's base URL before
starting Next.js:

```powershell
$env:NEXT_PUBLIC_AURAGEN_API_BASE_URL = "http://127.0.0.1:4000"
npm run dev
```

The frontend builds `/api/adaptive-ui`, `/api/insights`,
`/api/metrics/summary`, and `/api/metrics/outcome` from this base URL. For
backward compatibility, `NEXT_PUBLIC_AURAGEN_ADAPTIVE_API_URL` remains
supported as the full adaptive UI endpoint when the new base URL is unset.
Insights and aggregate metrics are optional; without either setting, local
adaptive UI behavior remains available and backend insights/metrics are
omitted. These public variables are not a place for secrets or credentials.
Telemetry payloads are allowlisted and validated before sending. See
[docs/api-contract.md](./docs/api-contract.md) for request and response shapes.

---

## API documentation

The frontend contract is documented in [docs/api-contract.md](./docs/api-contract.md).
The nested backend's endpoint and error details are in
[backend/docs/API.md](./backend/docs/API.md). The root and nested
implementations overlap, but are separate codebases; verify the selected
implementation against the contract before deployment.

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Server status and active layout provider (`groq`, `claude`, or `rules`). |
| `GET` | `/api/config` | Non-secret provider/model settings (nested implementation). |
| `POST` | `/api/adaptive-ui` | Accepts `{score, events}`, returns `{uiSpec, reason}`. Response header `X-Aura-Source` indicates `llm` or `rules`. |
| `POST` | `/api/insights` | Accepts `{score, events}`, returns `{summary, suggestions, source, provider}` for AI-driven UX recommendations. |
| `POST` | `/api/metrics/outcome` | Stores anonymous before/after metrics (`reason`, `mode`, `beforeScore`, `afterScore`). |
| `GET` | `/api/metrics/summary` | Returns aggregate conversion and score delta statistics. |
| `WS` | `/ws` | Backend WebSocket channel (`{"type": "interaction_context", "payload": {...}}`); not used by the frontend. |

---

## 🧠 Adaptive Intelligence & LLM Configuration

Set keys in the selected backend's `.env` file (ignored by Git). Defaults can
vary between the two implementations; consult its `.env.example`:

| Variable | Description | Default |
|---|---|---|
| `LLM_PROVIDER` | Selection mode: `auto` (prefers Groq, then Claude), `groq`, `claude`, or `rules` | `auto` |
| `GROQ_API_KEY` | Groq Cloud API authentication key | *None* |
| `GROQ_MODEL` | Groq model identifier | `openai/gpt-oss-20b` |
| `ANTHROPIC_API_KEY` | Anthropic API key | *None* |
| `ANTHROPIC_MODEL` | Claude model identifier | See selected `.env.example` |
| `PORT` | Backend port | `4000` |

### How Layouts Are Chosen
1. **Input Sanitization**: Request payload is strictly validated. Only numeric friction scores (0–100) and event primitives (types and durations) are accepted. Form values and PII are never accepted.
2. **Cause Extraction**: Primary friction cause is determined (`validation_errors`, `repeated_clicks`, `hesitation`, or `general`).
3. **Model Synthesis**: If configured, the active LLM proposes field groupings, labels, and contextual help text tailored to the cause. Layout mode is enforced (`one_question` for severe hesitation; `wizard` for multi-field friction).
4. **Resilient Fallback**: If LLM calls fail, time out, or produce invalid specs, the backend returns a rule-based layout.

---

## 🗺️ Application Routes

| Route | Purpose |
|---|---|
| `/` | Landing page explaining AuraGen architecture and value proposition |
| `/dashboard` | Operational dashboard with live session telemetry indicators and illustrative metrics |
| `/application` | Dense, multi-section financial application with real-time heuristic friction tracking |
| `/simplified` | Guided step-by-step wizard dynamically rendered with full draft state preservation |
| `/analytics` | Real-time session telemetry charts, before/after comparisons, and CSV export |
| `/demo` | Interactive scenario runner to test hesitation, repeated click, and validation error adaptations |

---

## 🧭 Interactive Demo Walkthrough

1. Open `/demo` or start from the dashboard.
2. Enable optional tracking via the **Consent Banner** (telemetry stays strictly in-memory).
3. Select a scripted friction scenario (e.g., *Repeated Validation Errors* or *Extended Hesitation*) and click **Run scenario**.
4. Enter application values in the form and trigger or click **Simplify my form**.
5. Edit values in the simplified wizard, progress through steps, and verify that returning to the standard form retains 100% of the draft data.
6. Navigate to `/analytics` to inspect interaction graphs and download an aggregate before/after adaptation CSV report.

---

## Testing and validation

### Frontend Verification

```powershell
npm run lint         # Run ESLint validation
npx tsc --noEmit     # Verify strict TypeScript types
npm test             # Run Vitest unit tests
npm run test:e2e     # Run Playwright end-to-end tests
npm run build        # Verify production Next.js build
```

### Backend Verification

```powershell
# Root implementation: run from the repository root
.venv\Scripts\activate
pytest

# Nested implementation: run from the backend directory after installing
# its development requirements
Set-Location backend
.venv\Scripts\activate
pip install -r requirements-dev.txt
pytest
```

---

## 🎨 Visual Identity & Design System

- **Palette**: Deep indigo/blue (`aura-600` / `#4f46e5`) primary accents on crisp neutral backgrounds (`slate-50` / `#f8fafc`).
- **Surface Elevation**: Layered white cards with subtle borders (`border-slate-200/80`) and soft shadows (`shadow-card`, `shadow-elevated`).
- **Typography**: Clean, readable sans-serif typography utilizing Inter.
- **Accessibility**: Includes high-contrast support, scalable font sizing (`.a11y-large`), dark-mode styling (`.a11y-dark`), and prominent focus outlines (`*:focus-visible`).

## Jury walkthrough and usability evaluation

1. Open **Financial Application**, enable optional tracking, and enter fictional values. Trigger repeated invalid validation attempts to show the guided-layout offer. Accept the offer or choose **Not now**.
2. Check the guided form and review screen for draft preservation. Stay in the selected mode for the observation window. AuraGen compares equal windows of at most 30 seconds and needs interaction evidence in both. An original-form session shorter than five seconds, an empty window, or a change of mode or route during observation yields an inconclusive result. The score is a behavioral friction proxy.
3. Return to the original form. Verify that edits remain and focus returns to the heading. Open **Dashboard** for the latest live decision and **Analytics** for the local outcome and CSV. The optional backend receives the existing aggregate score pair when available.
4. Open **Demo** for isolated scripted interactions. Normal use offers no adaptation. Run repeated clicks or validation errors, accept or decline the offer, and return to the original preview to check the draft. Invalid specification and provider unavailable are deterministic simulated recovery scenarios.
5. On **Demo**, start an anonymous usability trial. Use the on-screen fictional values and select static or local rules. Adaptive mode offers guidance after two invalid attempts. Complete or end the trial and export CSV before leaving the demo route. LLM trials are disabled pending verification that the evaluation deployment uses its own metrics database, separate from the live deployment. Each record identifies the actual response source, including fallback. Run comparable tasks and record mode order, sample size and testing conditions alongside the export. Scripted and automated runs are excluded from participant results.

The application starts without participant records. Form drafts and trial records stay in memory. The CSV exports trial measurements and excludes the fictional task values.
