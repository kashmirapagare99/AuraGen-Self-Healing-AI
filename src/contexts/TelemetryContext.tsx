"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { FrictionEvent, FrictionEventType } from "@/types/friction";
import { createTelemetryEvent } from "@/utils/telemetry";

interface TelemetryContextValue {
  trackingEnabled: boolean;
  events: FrictionEvent[];
  setTrackingEnabled: (enabled: boolean) => void;
  getConsentStartedAt: () => number | null;
  getConsentSignal: () => AbortSignal | undefined;
  recordEvent: (type: FrictionEventType, durationMs?: number) => void;
}

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

export function TelemetryProvider({ children }: { children: ReactNode }) {
  const [trackingEnabled, setTrackingEnabledState] = useState(false);
  const [events, setEvents] = useState<FrictionEvent[]>([]);
  const trackingEnabledRef = useRef(false);
  const consentController = useRef<AbortController | null>(null);
  const consentStartedAt = useRef<number | null>(null);
  const getConsentStartedAt = useCallback(() => consentStartedAt.current, []);
  const getConsentSignal = useCallback(() => consentController.current?.signal, []);

  const setTrackingEnabled = useCallback((enabled: boolean) => {
    if (enabled === trackingEnabledRef.current) return;
    if (enabled) {
      consentStartedAt.current = Date.now();
      consentController.current = new AbortController();
    } else {
      consentStartedAt.current = null;
      consentController.current?.abort();
      consentController.current = null;
    }
    trackingEnabledRef.current = enabled;
    setTrackingEnabledState(enabled);
    if (!enabled) {
      setEvents([]);
    }
  }, []);

  const recordEvent = useCallback(
    (type: FrictionEventType, durationMs?: number) => {
      const event = createTelemetryEvent(
        trackingEnabledRef.current,
        type,
        Date.now(),
        durationMs
      );
      if (!event) return;

      setEvents((current) => [...current.slice(-999), event]);
    },
    []
  );

  const value = useMemo(
    () => ({
      trackingEnabled,
      events,
      setTrackingEnabled,
      getConsentStartedAt,
      getConsentSignal,
      recordEvent,
    }),
    [trackingEnabled, events, setTrackingEnabled, getConsentStartedAt, getConsentSignal, recordEvent]
  );

  return (
    <TelemetryContext.Provider value={value}>
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetryContext() {
  const context = useContext(TelemetryContext);
  if (!context) {
    throw new Error(
      "useTelemetryContext must be used within a TelemetryProvider"
    );
  }
  return context;
}
