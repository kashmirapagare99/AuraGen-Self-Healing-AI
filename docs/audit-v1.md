# AuraGen v1 Audit

## Scope and requirements source

This audit covers the existing App Router pages, shared components, and `src/types` definitions. The requested `docs/PRD-v1.md` was not present in the workspace. The Step 1–9 requirements supplied in the task are therefore used as the target baseline for this audit.

## Existing routes and behavior

| Route | Existing implementation | Static or mocked behavior |
|---|---|---|
| `/` | Marketing-style landing page with navigation to the product pages and descriptions of the intended adaptation flow. | Feature claims describe intended behavior; no interaction or adaptation logic is connected. |
| `/dashboard` | Operations dashboard with metric cards, navigation, a friction indicator, and recent application activity. | Metrics and activity records are hard-coded sample values. No live session or telemetry data is read. |
| `/application` | Preview cards describing personal, financial, and application details; links to the wizard and dashboard. | There are no input controls, form submission, validation, progress tracking, or shared form state. |
| `/simplified` | Four-step wizard preview with links back to the application page. | There are no steps a user can advance through, editable values, review, or state transfer. |
| `/analytics` | Prototype analytics page with a score, event counts, threshold, and privacy messaging. | The displayed values are constants; there is no event collection, consent flow, chart history, or export. |

`src/app/layout.tsx` provides global metadata, the Inter font, and global styles. The landing page uses its own `Navbar` and `Footer`; the dashboard-area routes use `DashboardLayout`, which composes `Navbar`, `Sidebar`, a content region, and `Footer`.

## Existing types and dependencies

- `src/types/form.ts` defines a Zod financial-application schema, inferred `FinancialFormData`, default values, and section/field key types. The schema is not currently connected to a rendered form.
- `src/types/friction.ts` defines friction event/state/weight types and default weights. No event detector, telemetry hook, or score calculator consumes these definitions.
- `src/types/index.ts` re-exports domain types.
- The manifest already includes React Hook Form, `@hookform/resolvers`, and Zod, so the financial form can use the requested stack without adding runtime dependencies.
- No test runner or E2E runner is configured in the package scripts. No test files were present in the inspected source tree.
- Current package scripts are `dev`, `build`, `start`, and `lint`; dedicated `typecheck` and `test` scripts are absent.

## Reusable components and conventions

### Layout components

- `DashboardLayout` provides the shared shell for product pages.
- `Navbar`, `Sidebar`, `PageHeader`, and `Footer` cover navigation and page framing.

### UI components

- `Button` supports variants, sizes, icons, loading, and native button props.
- `Card` and its header/title/description/content/footer subcomponents provide consistent content surfaces.
- `Badge` provides status labels.
- `ProgressBar` provides a bounded visual progress indicator.
- `src/utils/cn.ts` combines conditional Tailwind classes with Tailwind Merge.

The existing design uses Tailwind utility classes and Aura/indigo/slate tokens. New pages and controls should follow these patterns rather than introduce another styling or component system.

## Gaps against the requested v2 steps

| Step | Current gap |
|---|---|
| 1. Functional form and shared state | The schema and defaults exist, but there is no rendered React Hook Form form, validation UI, progress, submit/reset behavior, or provider shared by `/application` and `/simplified`. |
| 2. Telemetry and consent | Friction types exist, but there is no consent UI, opt-out, in-memory tracker, privacy-safe event detector, or unit-test setup. |
| 3. Cognitive load score | No scoring utility, thresholds, hook, or live indicator exists. Existing displayed scores are fixed sample values and should be clearly labelled as prototype heuristics when made dynamic. |
| 4. Adaptive UI and state preservation | There is no Zod UI-spec schema, safe component registry/renderer, assistance prompt, functional wizard, one-question mode, or state-preserving route transition. |
| 5. AI service layer | No service or WebSocket stub exists. There is no mock-first typed request/response contract or backend contract document. |
| 6. Adaptation UX | No adaptation reason notification, before/after comparison, contextual field help, or post-adaptation score/revert flow exists. |
| 7. Demo route | `/demo` and scripted interactive scenarios do not exist. |
| 8. Analytics and accessibility | Dashboard/analytics values are static. There are no charts, metric export, accessibility preferences, or dynamic focus/announcements for adaptation and wizard changes. |
| 9. Tests and documentation | No unit/E2E test setup or demo guide is present. README describes several capabilities as working even though the related pages are currently previews; it should be revised to match the delivered v2 behavior. |

## Proposed additive folder layout

Keep the existing App Router, `components/layout`, `components/ui`, `types`, and `utils` organization. Add only the files needed for the requested features:

```text
docs/
├── audit-v1.md
└── api-contract.md
src/
├── app/
│   ├── demo/page.tsx
│   └── ...existing routes...
├── components/
│   ├── adaptive/                 # Validated-spec renderer and adaptation UX
│   ├── form/                     # Shared financial form sections and wizard
│   ├── telemetry/                # Consent and score indicators
│   ├── layout/                   # Existing shared layout components
│   └── ui/                       # Existing shared UI primitives
├── contexts/
│   └── FormStateContext.tsx      # In-memory shared form state
├── hooks/
│   ├── useTelemetry.ts
│   └── useCognitiveLoad.ts
├── services/
│   ├── api.ts                    # Mock-first typed adaptive-UI service
│   └── websocket.ts              # Typed future integration stub
├── types/
│   ├── form.ts                   # Existing form definitions
│   ├── friction.ts               # Existing friction definitions
│   └── ui-spec.ts                # Validated adaptive UI specification
└── utils/
    ├── cn.ts                     # Existing class-name helper
    └── cognitive-load.ts         # Pure configurable scoring function
tests/
├── unit/
└── e2e/
```

This is a proposal, not a required migration. Existing routes and component locations remain intact; the proposed additions make shared form state, consent-gated telemetry, scoring, and validated UI rendering separate and testable without introducing a backend.

## Audit outcome

V1 is a presentational prototype with reusable layout/UI primitives and initial form/friction type definitions. It is not yet a functional adaptive application. The safest implementation path is to add the shared form state and working form first, then build opt-in in-memory telemetry and scoring, and only then connect adaptation, mock service behavior, analytics, accessibility, and tests.

## Verification

- Manually compare the route and component inventory above with `src/app`, `src/components`, and `src/types`.
- Confirm the target PRD exists before treating this audit as a PRD review; `docs/PRD-v1.md` was not found during this audit.
