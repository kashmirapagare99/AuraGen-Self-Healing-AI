"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Download, MousePointerClick, Database, TrendingUp } from "lucide-react";
import { AccessibilityControls } from "@/components/accessibility/AccessibilityControls";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { TelemetryChart } from "@/components/telemetry/TelemetryChart";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useAdaptiveUI } from "@/contexts/AdaptiveUIContext";
import { useTelemetryContext } from "@/contexts/TelemetryContext";
import { FrictionEvent, FrictionEventType } from "@/types/friction";
import { scoreCognitiveLoad } from "@/utils/cognitive-load";
import { compareObservations } from "@/utils/adaptation-outcome";
import { csvDownloadUrl } from "@/utils/csv";
import { useCognitiveLoad } from "@/hooks/useCognitiveLoad";
import { requestMetricsSummary, type MetricsSummary } from "@/services/api";

const displayedEvents = 20;

function countEvents(
  events: readonly FrictionEvent[],
  types: readonly FrictionEventType[]
) {
  return events.filter((event) => types.includes(event.type)).length;
}

export default function AnalyticsPage() {
  const { events, trackingEnabled } = useTelemetryContext();
  const { record } = useAdaptiveUI();
  const before = record?.baseline ?? null;
  const after = record?.post ?? null;
  const { change, percentReduction } = compareObservations(before, after);
  const [metricsSummary, setMetricsSummary] = useState<MetricsSummary | null>(null);
  const [summaryLoaded, setSummaryLoaded] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const loadingSummary = !summaryLoaded;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const fetchSummary = async () => {
      try {
        const result = await requestMetricsSummary(controller.signal);
        if (active) setMetricsSummary(result);
      } catch (error) {
        if (active && !(error instanceof Error && error.name === "AbortError")) {
          setSummaryError(
            error instanceof Error
              ? error.message
              : "An unexpected backend request error occurred."
          );
        }
      } finally {
        if (active) setSummaryLoaded(true);
      }
    };

    void fetchSummary();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const { score: currentScore } = useCognitiveLoad();
  const visibleEvents = events.slice(-displayedEvents);
  const startIndex = events.length - visibleEvents.length;
  const clicks = countEvents(visibleEvents, ["repeated_click"]);
  const hesitations = countEvents(visibleEvents, [
    "extended_hesitation",
    "long_pause",
  ]);
  const errors = countEvents(visibleEvents, [
    "validation_error",
    "repeated_attempt",
  ]);

  const scorePoints = visibleEvents.map((_, index) => ({
    label: String(startIndex + index + 1),
    value: scoreCognitiveLoad(
      events.slice(0, startIndex + index + 1)
    ).score,
  }));
  const eventPoints = (
    types: readonly FrictionEventType[]
  ) =>
    visibleEvents.map((event, index) => ({
      label: String(startIndex + index + 1),
      value: types.includes(event.type) ? 1 : 0,
    }));

  const rows = [
    ["Friction proxy score", before?.score ?? null, after?.score ?? null],
    ["Validation attempts", before?.validationAttempts ?? null, after?.validationAttempts ?? null],
    ["Form progress (%)", before?.progress ?? null, after?.progress ?? null],
    ["Completed by window end", before?.completed == null ? null : String(before.completed), after?.completed == null ? null : String(after.completed)],
  ] as const;
  const csvDownloadHref = csvDownloadUrl([
    ["Live session metric", "Before adaptation", "After adaptation"],
    ...rows,
    ["Score change", null, change],
    ["Percent reduction", null, percentReduction],
    ["Outcome", null, record?.outcome ?? null],
    ["Eventual completion", null, record?.appliedAt == null ? null : String(record.eventuallyCompleted)],
    ["Rolled back", null, record?.appliedAt == null ? null : String(record.rollback)],
  ]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Interaction Telemetry & Analytics"
          description="Explore privacy-safe signals held in memory for this browser session and backend aggregates."
          badge={
            <Badge variant={trackingEnabled ? "success" : "outline"} dot>
              {trackingEnabled ? "Tracking active" : "Tracking off"}
            </Badge>
          }
          actions={
            <div className="flex flex-wrap gap-2">
              <a
                href={csvDownloadHref}
                download="auragen-before-after-metrics.csv"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 shadow-subtle transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-aura-600"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export before/after CSV
              </a>
              <ButtonLink
                href="/application"
                size="sm"
                variant="accent"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Test the form
              </ButtonLink>
            </div>
          }
        />

        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Prototype analytics only. Demo-route scenarios are scripted and
          simulated; optional backend aggregates are fetched when configured.
          Turning tracking off clears this session&apos;s telemetry.
        </p>

        {/* Backend Metrics Summary */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Database className="h-4 w-4 text-aura-600" />
                  Backend Aggregate Metrics
                </CardTitle>
                <CardDescription>
                  Anonymous aggregates from all consented sessions stored in the backend.
                </CardDescription>
              </div>
              <Badge variant={metricsSummary ? "success" : "outline"} dot>
                {metricsSummary ? "Connected" : "Not connected"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {loadingSummary ? (
              <p className="text-sm text-slate-500">Loading backend metrics...</p>
            ) : metricsSummary ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <BackendMetricCard
                  title="Total Adaptations"
                  value={metricsSummary.adaptations.total}
                  description="Total layout adaptations recorded"
                  icon={<TrendingUp className="h-4 w-4 text-aura-600" />}
                />
                <BackendMetricCard
                  title="Avg Friction Score"
                  value={
                    metricsSummary.adaptations.averageScore !== null
                      ? metricsSummary.adaptations.averageScore.toFixed(1)
                      : "—"
                  }
                  description="Average friction score at adaptation"
                  icon={<Activity className="h-4 w-4 text-indigo-600" />}
                />
                <BackendMetricCard
                  title="Outcomes Recorded"
                  value={metricsSummary.outcomes.total}
                  description="Before/after outcome reports received"
                  icon={<Database className="h-4 w-4 text-emerald-600" />}
                />
                <BackendMetricCard
                  title="Improvement Rate"
                  value={
                    metricsSummary.outcomes.total > 0
                      ? `${Math.round(
                          (metricsSummary.outcomes.improved /
                            metricsSummary.outcomes.total) *
                            100
                        )}%`
                      : "—"
                  }
                  description="Outcomes where score decreased"
                  icon={<TrendingUp className="h-4 w-4 text-rose-600" />}
                />
              </div>
            ) : summaryError ? (
              <p className="text-sm text-rose-700" role="alert">
                Unable to load backend metrics: {summaryError}
              </p>
            ) : (
              <p className="text-sm text-slate-500">
                Backend not connected. Set NEXT_PUBLIC_AURAGEN_API_BASE_URL to enable.
              </p>
            )}

            {metricsSummary && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Adaptations by Reason
                  </p>
                  <p className="mt-1 text-sm font-mono text-slate-700">
                    {JSON.stringify(metricsSummary.adaptations.byReason, null, 2)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Adaptations by Source
                  </p>
                  <p className="mt-1 text-sm font-mono text-slate-700">
                    {JSON.stringify(metricsSummary.adaptations.bySource, null, 2)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Outcome Averages
                  </p>
                  <p className="mt-1 text-sm font-mono text-slate-700">
                    Before:{" "}
                    {metricsSummary.outcomes.averageBeforeScore?.toFixed(1) ?? "—"} | After:{" "}
                    {metricsSummary.outcomes.averageAfterScore?.toFixed(1) ?? "—"}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-indigo-600" />
                Current prototype score
              </CardTitle>
              <CardDescription>
                Heuristic only; not a validated measure of cognitive state.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-3xl font-black text-slate-900">
                {currentScore} / 100
              </p>
              <ProgressBar value={currentScore} max={100} variant="friction" />
            </CardContent>
          </Card>
          <MetricCard
            title="Repeated clicks"
            description="Detected rapid repeated clicks"
            value={clicks}
            icon={<MousePointerClick className="h-4 w-4 text-aura-600" />}
          />
          <MetricCard
            title="Hesitation signals"
            description="Long pauses or extended field interactions"
            value={hesitations}
            icon={<Activity className="h-4 w-4 text-amber-600" />}
          />
          <MetricCard
            title="Validation errors"
            description="Errors and repeated failed attempts"
            value={errors}
            icon={<Activity className="h-4 w-4 text-rose-600" />}
          />
        </div>

        <section aria-labelledby="telemetry-charts-heading" className="space-y-4">
          <div>
            <h2
              id="telemetry-charts-heading"
              className="text-lg font-semibold text-slate-900"
            >
              Session signals over time
            </h2>
            <p className="text-sm text-slate-500">
              Event sequence is shown for the latest {displayedEvents} events;
              scores are recomputed cumulatively.
            </p>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard
              title="Repeated clicks"
              description="Click signal by event sequence"
              points={eventPoints(["repeated_click"])}
              color="#7c3aed"
            />
            <ChartCard
              title="Hesitation"
              description="Hesitation and long-pause signals by event sequence"
              points={eventPoints(["extended_hesitation", "long_pause"])}
              color="#d97706"
            />
            <ChartCard
              title="Validation errors"
              description="Validation error and repeated-attempt signals by event sequence"
              points={eventPoints(["validation_error", "repeated_attempt"])}
              color="#e11d48"
            />
            <ChartCard
              title="Prototype score over time"
              description="Cumulative heuristic score by event sequence"
              points={scorePoints}
              color="#2563eb"
            />
          </div>
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Before/after adaptation</CardTitle>
            <CardDescription>
              Live comparisons use equal consented windows of 5 to 30 seconds with at least two interaction timestamps each. The score is an interaction friction proxy.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {rows.map(([label, baseline, post]) => (
              <MetricValue key={label} label={label}
                value={`${baseline ?? "Unavailable"} → ${post ?? "Unavailable"}`} />
            ))}
            <MetricValue label="Score change" value={change == null ? "Unavailable" : String(change)} />
            <MetricValue label="Percent reduction" value={percentReduction == null ? "Unavailable" : `${percentReduction.toFixed(1)}%`} />
            <MetricValue label="Local outcome" value={record?.outcome?.replaceAll("_", " ") ?? "Unavailable"} />
            <MetricValue label="Eventual completion" value={record?.appliedAt == null ? "Unavailable" : record.eventuallyCompleted ? "Yes" : "No"} />
            <MetricValue label="Rolled back" value={record?.appliedAt == null ? "Unavailable" : record.rollback ? "Yes" : "No"} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Accessibility preferences</CardTitle>
            <CardDescription>
              Adjust text size, contrast, and color theme for this open session.
              Preferences are not persisted.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AccessibilityControls />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Privacy boundary</CardTitle>
                <CardDescription>
                  Telemetry is consent-gated, session-only, and never includes
                  field names or values.
                </CardDescription>
              </div>
              <Badge variant={trackingEnabled ? "success" : "outline"}>
                {trackingEnabled ? "Consent active" : "Consent off"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-slate-600">
            Turning tracking off immediately clears in-memory interaction
            events. Financial draft values are held separately in React state
            and are never exported with telemetry.
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

function MetricCard({
  title,
  description,
  value,
  icon,
}: {
  title: string;
  description: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {icon}
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-black text-slate-900">{value}</p>
      </CardContent>
    </Card>
  );
}

function BackendMetricCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {icon}
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-black text-slate-900">{value}</p>
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  description,
  points,
  color,
}: {
  title: string;
  description: string;
  points: { label: string; value: number }[];
  color: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <TelemetryChart
          title={title}
          description={description}
          points={points}
          color={color}
        />
      </CardContent>
    </Card>
  );
}

function MetricValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
    </div>
  );
}