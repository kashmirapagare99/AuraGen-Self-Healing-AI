"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { adaptiveUIResponseSchema, createMockAdaptiveUIResponse, requestAdaptiveUI, supportsIsolatedEvaluation } from "@/services/api";
import { demoScenarioOptions, demoScenarioSignals, type DemoScenario } from "@/utils/demo-scenarios";
import { decisionSourceLabel, type DecisionSource } from "@/types/adaptation";
import { csvDownloadUrl } from "@/utils/csv";
import { scoreCognitiveLoad, DEFAULT_COGNITIVE_LOAD_CONFIG } from "@/utils/cognitive-load";

const fictionalTask = { monthlyIncome: "4200", requestedAmount: "6000", applicationPurpose: "Training course" };
const fields: readonly { key: keyof typeof fictionalTask; label: string; help?: string }[] = [
  { key: "monthlyIncome", label: "Monthly income" },
  { key: "requestedAmount", label: "Requested amount" },
  { key: "applicationPurpose", label: "Application purpose" },
];
type Mode = "static" | "rules" | "llm";
type Scenario = DemoScenario | "invalid_spec" | "provider_failure";
const recoveryOptions = [
  { id: "invalid_spec", label: "Invalid specification" },
  { id: "provider_failure", label: "Provider unavailable" },
] as const;
const trialModes: Record<Mode, string> = {
  static: "Static form", rules: "Local rules-based adaptation", llm: "Isolated LLM request",
};
interface TrialResult {
  id: string;
  mode: Mode;
  durationMs: number;
  attempts: number;
  completed: boolean;
  adaptations: number;
  source: DecisionSource | null;
  difficulty: string;
}

export default function DemoPage() {
  const [scenario, setScenario] = useState<Scenario>("normal");
  const [fixture, setFixture] = useState<Scenario | null>(null);
  const [mode, setMode] = useState<Mode>("static");
  const [trial, setTrial] = useState<{ id: string; started: number; mode: Mode } | null>(null);
  const [results, setResults] = useState<TrialResult[]>([]);
  const [draft, setDraft] = useState({ monthlyIncome: "", requestedAmount: "", applicationPurpose: "" });
  const [difficulty, setDifficulty] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [adaptations, setAdaptations] = useState(0);
  const [decision, setDecision] = useState<Awaited<ReturnType<typeof requestAdaptiveUI>> | null>(null);
  const [guided, setGuided] = useState(false);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (guided) heading.current?.focus();
  }, [guided, step]);

  const scriptedEvents = fixture && fixture !== "invalid_spec" && fixture !== "provider_failure"
    ? demoScenarioSignals[fixture].map((signal, timestamp) => ({ ...signal, timestamp }))
    : [];
  const trialEvents = Array.from({ length: attempts }, (_, timestamp) => ({ type: "validation_error" as const, timestamp }));
  const events = trial ? trialEvents : scriptedEvents;
  const score = scoreCognitiveLoad(events).score;
  const offered = trial ? trial.mode !== "static" && attempts >= 2 && adaptations === 0 :
    fixture !== null && (score >= DEFAULT_COGNITIVE_LOAD_CONFIG.thresholds.high ||
      fixture === "invalid_spec" || fixture === "provider_failure");
  const orderedFields = decision?.uiSpec.steps.flatMap(({ fields: stepFields }) => stepFields.flatMap((field) => {
    const known = fields.find(({ key }) => key === field.key);
    return known ? [{ ...known, label: field.label, help: field.helpText }] : [];
  })) ?? fields;
  const displayedFields = guided ? orderedFields.slice(step, step + 1) : fields;

  function resetFlow() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setDraft({ monthlyIncome: "", requestedAmount: "", applicationPurpose: "" });
    setDifficulty("");
    setAttempts(0);
    setAdaptations(0);
    setDecision(null);
    setGuided(false);
    setStep(0);
    setError("");
    setStatus("");
  }

  async function adapt() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    const input = { score, events };
    try {
      const safeLayout = createMockAdaptiveUIResponse(input);
      const validation = fixture === "invalid_spec" &&
        !adaptiveUIResponseSchema.safeParse({ ...safeLayout, uiSpec: {} }).success
        ? "invalid_recovered" : "valid";
      const next = trial?.mode === "llm"
        ? await requestAdaptiveUI(input, { signal: controller.signal, isolatedEvaluation: true })
        : { ...safeLayout, source: trial ? "local_fallback" : "simulation", latencyMs: null, validation } as const;
      controller.signal.throwIfAborted();
      setDecision(next);
      setGuided(true);
      setStep(0);
      setAdaptations((count) => count + 1);
      setStatus(fixture === "provider_failure" ? "Simulated provider failure. Opened the deterministic fallback." :
        validation === "invalid_recovered" ? "Simulated invalid specification. Opened the deterministic fallback." :
        "Guided layout opened with the current draft.");
      requestAnimationFrame(() => heading.current?.focus());
    } catch {
      if (!controller.signal.aborted) setError("The isolated evaluation request could not start.");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  function finish(completed: boolean) {
    if (trial) {
      setResults((existing) => [...existing, {
        id: trial.id, mode: trial.mode, durationMs: Math.round(performance.now() - trial.started),
        attempts, completed, adaptations, source: decision?.source ?? null, difficulty,
      }]);
      resetFlow();
      setTrial(null);
      setStatus("Anonymous trial recorded for this open session.");
    } else {
      setStatus(completed ? "Simulated completion. Outcome inconclusive because no live observation was collected." : "Simulated rollback. The draft is preserved.");
    }
  }

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!displayedFields.every(({ key }) => draft[key].trim() === fictionalTask[key])) {
      setAttempts((count) => count + 1);
      setError("Match the fictional task values shown above.");
      return;
    }
    setError("");
    if (guided && step < orderedFields.length - 1) setStep(step + 1);
    else finish(true);
  }

  const exportUrl = csvDownloadUrl([
    ["Anonymous trial ID", "Trial mode", "Completion time (ms)", "Validation attempts", "Completed", "Adaptations", "Effective source", "Difficulty"],
    ...results.map((result) => [
      result.id, trialModes[result.mode], result.durationMs, result.attempts, String(result.completed),
      result.adaptations, result.source ? decisionSourceLabel[result.source] : null, result.difficulty || null,
    ]),
  ]);

  return (
    <DashboardLayout>
      <PageHeader title="AuraGen Interactive Demo" description="Rehearse scripted scenarios or run an anonymous usability trial with fictional data." />
      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Scripted simulation</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm">Scenario
              <select className="rounded border p-2" value={scenario} disabled={!!trial}
                onChange={(event) => setScenario(event.target.value as Scenario)}>
                {[...demoScenarioOptions, ...recoveryOptions].map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <Button disabled={!!trial} onClick={() => { resetFlow(); setFixture(scenario); setStatus("Simulation started."); }}>Run scenario</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Controlled usability evaluation</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm">Use fictional values. Starting a trial opts in to anonymous, in-memory measurement and CSV export.</p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm">Trial mode
                <select className="rounded border p-2" value={mode} disabled={!!trial} onChange={({ target }) => setMode(target.value as Mode)}>
                  {Object.entries(trialModes).map(([key, label]) => <option key={key} value={key} disabled={key === "llm" && !supportsIsolatedEvaluation}>{label}</option>)}
                </select>
              </label>
              <Button disabled={!!trial || (mode === "llm" && !supportsIsolatedEvaluation)} onClick={() => {
                resetFlow(); setFixture(null);
                setTrial({ id: crypto.randomUUID(), started: performance.now(), mode });
              }}>Start anonymous trial</Button>
              {!!results.length && <a className="text-sm font-semibold underline" href={exportUrl} download="auragen-usability-trials.csv">Export evaluation CSV</a>}
            </div>
            {!supportsIsolatedEvaluation && <p className="text-sm">LLM trials are disabled pending verification of isolated backend storage.</p>}
            <p className="text-sm">{results.length} participant trial records in this session.</p>
          </CardContent>
        </Card>
        {(fixture || trial) && (
          <Card>
            <CardHeader><h2 ref={heading} tabIndex={-1} className="text-lg font-semibold">
              {trial ? trialModes[trial.mode] : "Simulated financial form"} · {guided ? "Guided layout" : "Original layout"}
            </h2></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm">
                {guided ? "Preview three fictional application fields one question at a time." : "Preview three fictional application fields together on one page."}
              </p>
              <p className="text-sm">Task values: monthly income 4200, requested amount 6000, purpose Training course.</p>
              <p className="text-sm">Friction proxy {score}/100. {offered && !guided && status !== "Adaptation declined." ? "A guided layout is available." : ""}</p>
              {decision && <p className="text-sm">Source: {decisionSourceLabel[decision.source]}. Reason: {decision.reason.replaceAll("_", " ")}.</p>}
              <div className="flex flex-wrap gap-2">
                {offered && !guided && status !== "Adaptation declined." && <>
                  <Button type="button" isLoading={busy} onClick={() => void adapt()}>Try guided layout</Button>
                  <Button type="button" variant="outline" disabled={busy} onClick={() => setStatus("Adaptation declined.")}>Keep original layout</Button>
                </>}
                {guided && <Button type="button" variant="outline" onClick={() => { setGuided(false); finishRollback(); }}>Return to original layout</Button>}
              </div>
              <form noValidate onSubmit={validate} className="space-y-4">
                {displayedFields.map(({ key, label, help }) => (
                  <div key={key} className="grid gap-1 text-sm">
                    <label htmlFor={`demo-${key}`}>{label}</label>
                    <input id={`demo-${key}`} className="rounded border p-2" value={draft[key]}
                      aria-describedby={help ? `demo-${key}-help` : undefined}
                      onChange={({ target }) => setDraft({ ...draft, [key]: target.value })} />
                    {help && <p id={`demo-${key}-help`} className="text-slate-600">{help}</p>}
                  </div>
                ))}
                {trial && (!guided || step === orderedFields.length - 1) && <label className="grid gap-1 text-sm">Task difficulty (optional)
                  <select className="rounded border p-2" value={difficulty} onChange={({ target }) => setDifficulty(target.value)}>
                    <option value="">No rating</option><option value="easy">Easy</option><option value="moderate">Moderate</option><option value="hard">Hard</option>
                  </select>
                </label>}
                {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
                <div className="flex flex-wrap gap-2">
                  {guided && step > 0 && <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>Previous</Button>}
                  <Button type="submit" disabled={busy}>{guided && step < orderedFields.length - 1 ? "Next" : "Validate task"}</Button>
                  {trial && <Button type="button" variant="outline" onClick={() => finish(false)}>End incomplete trial</Button>}
                </div>
              </form>
            </CardContent>
          </Card>
        )}
        <p role="status" className="text-sm">{status}</p>
      </div>
    </DashboardLayout>
  );

  function finishRollback() {
    setStatus(trial ? "Returned to the original layout with the same trial draft." : "Simulated rollback. The draft is preserved.");
    requestAnimationFrame(() => heading.current?.focus());
  }
}
