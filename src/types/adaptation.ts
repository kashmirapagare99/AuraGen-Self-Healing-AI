import type { AdaptiveUIReason } from "../services/api";
import type { FrictionEventType } from "./friction";
import type { UISpec } from "./ui-spec";

export type AdaptationOrigin = "live" | "simulation" | "evaluation";
export type DecisionSource =
  | "backend_llm"
  | "backend_rules"
  | "backend_unknown"
  | "local_fallback"
  | "simulation";

export const decisionSourceLabel: Record<DecisionSource, string> = {
  backend_llm: "Backend LLM",
  backend_rules: "Backend rules",
  backend_unknown: "Backend · source unavailable",
  local_fallback: "Local fallback",
  simulation: "Simulation",
};

export interface AdaptationObservation {
  durationMs: number;
  score: number | null;
  validationAttempts: number | null;
  progress: number | null;
  completed: boolean | null;
}

export interface AdaptationRecord {
  id: string;
  timestamp: number;
  origin: AdaptationOrigin;
  signals: readonly FrictionEventType[];
  trigger: "manual" | "friction";
  reason: AdaptiveUIReason | null;
  mode: UISpec["mode"] | null;
  source: DecisionSource | null;
  latencyMs: number | null;
  validation: "valid" | "invalid_recovered" | null;
  acceptance: "accepted" | "declined" | null;
  baseline: AdaptationObservation | null;
  post: AdaptationObservation | null;
  outcome: "observing" | "lower_friction" | "unchanged_or_higher" | "inconclusive" | null;
  eventuallyCompleted: boolean;
  rollback: boolean;
  phase: "declined" | "requesting" | "canceled" | "observing" | "evaluated";
  appliedAt: number | null;
}
