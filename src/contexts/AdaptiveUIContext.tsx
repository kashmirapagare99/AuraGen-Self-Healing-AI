"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { AdaptationRecord } from "@/types/adaptation";
import { usePathname } from "next/navigation";
import { DEFAULT_ADAPTIVE_UI_SPEC, type UISpec } from "@/types/ui-spec";

interface AdaptationState {
  record: AdaptationRecord | null;
  uiSpec: UISpec;
}

interface AdaptiveUIContextValue extends AdaptationState {
  startAdaptation: (record: AdaptationRecord) => void;
  updateAdaptation: (id: string, changes: Partial<AdaptationRecord>, spec?: UISpec) => boolean;
  claimOutcome: (id: string) => boolean;
}

const defaultState: AdaptationState = { record: null, uiSpec: DEFAULT_ADAPTIVE_UI_SPEC };
const AdaptiveUIContext = createContext<AdaptiveUIContextValue | null>(null);

export function AdaptiveUIProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(defaultState);
  const current = useRef(state);
  const claimedOutcome = useRef<string | null>(null);
  const pathname = usePathname();
  const previousPath = useRef(pathname);

  const startAdaptation = useCallback((record: AdaptationRecord) => {
    current.current = { record, uiSpec: DEFAULT_ADAPTIVE_UI_SPEC };
    setState(current.current);
  }, []);

  const updateAdaptation = useCallback((id: string, changes: Partial<AdaptationRecord>, spec?: UISpec) => {
    const { record, uiSpec } = current.current;
    if (!record || record.id !== id) return false;
    current.current = { record: { ...record, ...changes }, uiSpec: spec ?? uiSpec };
    setState(current.current);
    return true;
  }, []);

  useEffect(() => {
    const prior = previousPath.current;
    previousPath.current = pathname;
    const record = current.current.record;
    if (prior === "/simplified" && pathname !== prior && record?.outcome === "observing") {
      updateAdaptation(record.id, { phase: "evaluated", outcome: "inconclusive" });
    }
  }, [pathname, updateAdaptation]);

  const claimOutcome = useCallback((id: string) => {
    if (current.current.record?.id !== id || claimedOutcome.current === id) return false;
    claimedOutcome.current = id;
    return true;
  }, []);

  return (
    <AdaptiveUIContext.Provider value={{ ...state, startAdaptation, updateAdaptation, claimOutcome }}>
      {children}
    </AdaptiveUIContext.Provider>
  );
}

export function useAdaptiveUI() {
  const context = useContext(AdaptiveUIContext);
  if (!context) throw new Error("useAdaptiveUI must be used within an AdaptiveUIProvider");
  return context;
}
