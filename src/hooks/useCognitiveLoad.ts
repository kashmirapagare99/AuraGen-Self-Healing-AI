"use client";

import { useEffect, useMemo, useState } from "react";
import { eventsInWindow, observationWindowMs } from "@/utils/adaptation-outcome";
import { useTelemetryContext } from "@/contexts/TelemetryContext";
import {
  CognitiveLoadConfig,
  DEFAULT_COGNITIVE_LOAD_CONFIG,
  scoreCognitiveLoad,
} from "@/utils/cognitive-load";

export function useCognitiveLoad(
  config: CognitiveLoadConfig = DEFAULT_COGNITIVE_LOAD_CONFIG
) {
  const { events, trackingEnabled } = useTelemetryContext();
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    if (!trackingEnabled) return;
    const interval = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [trackingEnabled]);

  const recentEvents = useMemo(() => {
    const now = Math.max(clock, events.at(-1)?.timestamp ?? 0);
    return eventsInWindow(events, now - observationWindowMs, now + 1);
  }, [clock, events]);
  const result = useMemo(() => scoreCognitiveLoad(recentEvents, config), [recentEvents, config]);

  return { ...result, recentEvents, trackingEnabled };
}
