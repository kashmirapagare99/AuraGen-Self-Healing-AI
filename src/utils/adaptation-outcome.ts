import type { AdaptationObservation } from "../types/adaptation";
import type { FrictionEvent } from "../types/friction";
import { scoreCognitiveLoad } from "./cognitive-load";

export const observationWindowMs = 30_000;
const minimumObservationMs = 5_000;
export const adaptationCooldownMs = 60_000;

export function baselineDuration(timestamp: number, formOpenedAt: number, consentStartedAt: number | null) {
  if (consentStartedAt == null) return null;
  const duration = Math.min(observationWindowMs, timestamp - Math.max(formOpenedAt, consentStartedAt));
  return duration >= minimumObservationMs ? duration : null;
}

export function eventsInWindow(events: readonly FrictionEvent[], start: number, end: number) {
  return events.filter(({ timestamp }) => timestamp >= start && timestamp < end);
}

export function measureObservation(
  events: readonly FrictionEvent[],
  start: number,
  progress: number | null,
  completed: boolean | null,
  durationMs = observationWindowMs
): AdaptationObservation {
  const observed = eventsInWindow(events, start, start + durationMs);
  const hasEvidence = new Set(observed.map(({ timestamp }) => timestamp)).size >= 2;
  return {
    durationMs,
    score: hasEvidence ? scoreCognitiveLoad(observed).score : null,
    validationAttempts: observed.length ? observed.filter(({ type }) => type === "validation_error").length : null,
    progress,
    completed,
  };
}

export function compareObservations(before: AdaptationObservation | null, after: AdaptationObservation | null) {
  if (before?.score == null || after?.score == null || before.durationMs !== after.durationMs) {
    return { status: "inconclusive", change: null, percentReduction: null } as const;
  }
  const change = after.score - before.score;
  return {
    status: change < 0 ? "lower_friction" : "unchanged_or_higher",
    change,
    percentReduction: before.score === 0 ? null : (-change / before.score) * 100,
  } as const;
}
