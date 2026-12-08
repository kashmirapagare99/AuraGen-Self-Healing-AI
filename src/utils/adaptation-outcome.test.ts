import { expect, it } from "vitest";
import { baselineDuration, measureObservation, compareObservations, observationWindowMs } from "./adaptation-outcome";

it("uses equal windows and does not read an empty window as zero friction", () => {
  const boundary = observationWindowMs;
  const events = [
    { type: "validation_error", timestamp: boundary - 2 },
    { type: "repeated_attempt", timestamp: boundary - 1 },
    { type: "field_time", timestamp: boundary, durationMs: 1000 },
    { type: "field_time", timestamp: boundary + 1, durationMs: 1000 },
    { type: "validation_error", timestamp: boundary * 2 },
  ] as const;
  const before = measureObservation(events, 0, 40, false);
  const after = measureObservation(events, boundary, 60, false);
  expect(before.validationAttempts).toBe(1);
  expect(after.validationAttempts).toBe(0);
  expect(compareObservations(before, after).status).toBe("lower_friction");
  expect(compareObservations(before, measureObservation([], boundary, null, null)).status).toBe("inconclusive");
  expect(compareObservations(after, after).percentReduction).toBeNull();
});

it("treats multiple signals from one timestamp as insufficient evidence", () => {
  const before = measureObservation([
    { type: "validation_error", timestamp: 1 },
    { type: "validation_error", timestamp: 2 },
  ], 0, 40, false);
  const after = measureObservation([
    { type: "field_time", timestamp: 30_001, durationMs: 100 },
    { type: "long_pause", timestamp: 30_001, durationMs: 30_000 },
  ], 30_000, 60, false);
  expect(compareObservations(before, after).status).toBe("inconclusive");
});

it("limits the baseline to the overlap between the form visit and current opt-in", () => {
  expect(baselineDuration(20_000, 0, 19_000)).toBeNull();
  expect(baselineDuration(20_000, 0, null)).toBeNull();
  expect(baselineDuration(20_000, 0, 14_000)).toBe(6_000);
  expect(baselineDuration(20_000, 14_000, 0)).toBe(6_000);
  expect(baselineDuration(60_000, 0, 0)).toBe(observationWindowMs);
});

it("does not compare scores across different durations", () => {
  const events = [
    { type: "validation_error", timestamp: 1 },
    { type: "validation_error", timestamp: 2 },
  ] as const;
  const short = measureObservation(events, 0, null, null, 5_000);
  const long = measureObservation(events, 0, null, null);
  expect(compareObservations(short, long).status).toBe("inconclusive");
});
