import { useEffect, useMemo, useState, type JSX } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import ErrorState from '@/components/Base/ErrorState';
import RefreshIndicator from '@/components/Base/RefreshIndicator';
import { useIncidents, useIncident, analysisError } from '@/hooks/useIncidents';
import { useMonitors } from '@/hooks/useMonitors';
import { ApiError } from '@/utils/api-error.utils';
import { formatRelativeTime } from '@/utils/format.utils';
import { endpoint } from '@/utils/incident.utils';
import type { Incident, IncidentAnalysis } from '@/api/contracts';
import type { Monitor } from '@/constants/monitors.constant';
import { ROUTES } from '@/constants';

const PAGE_SIZE = 8;

function formatErrorType(errorType: Incident['lastErrorType']): string {
  if (!errorType) return 'Error recorded';
  const map: Record<NonNullable<Incident['lastErrorType']>, string> = {
    UNEXPECTED_STATUS: 'Unexpected status',
    TIMEOUT: 'Timeout',
    DNS_ERROR: 'DNS error',
    TLS_ERROR: 'TLS error',
    NETWORK_ERROR: 'Network error',
    BLOCKED_URL: 'Blocked URL',
  };
  return map[errorType] ?? errorType.replaceAll('_', ' ');
}

function getAnalysisStatusBadge(
  analysis: IncidentAnalysis | null | undefined,
  isPendingDetail: boolean,
  isErrorDetail: boolean
): { label: string; className: string } {
  if (isErrorDetail) {
    return {
      label: 'Error',
      className: 'bg-[#fee8e8] text-[#dc2626]',
    };
  }
  if (isPendingDetail) {
    return {
      label: 'Loading...',
      className: 'bg-[#eef0fa] text-[#505575]',
    };
  }
  if (analysis?.status === 'COMPLETED') {
    return {
      label: 'Analyzed',
      className: 'bg-[#e6f9ed] text-[#15803d]',
    };
  }
  if (analysis?.status === 'PENDING') {
    return {
      label: 'Analyzing',
      className: 'bg-[#fef3c7] text-[#b45309]',
    };
  }
  if (analysis?.status === 'FAILED') {
    return {
      label: 'Failed',
      className: 'bg-[#fee8e8] text-[#dc2626]',
    };
  }
  return {
    label: 'Not analyzed',
    className: 'bg-[#eef0fa] text-[#505575]',
  };
}

function getSeverityBadge(severity: IncidentAnalysis['severity']) {
  if (severity === 'HIGH') {
    return {
      label: 'High severity',
      className: 'bg-[#fee8e8] text-[#dc2626]',
    };
  }
  if (severity === 'MEDIUM') {
    return {
      label: 'Medium severity',
      className: 'bg-[#fef3c7] text-[#b45309]',
    };
  }
  if (severity === 'LOW') {
    return {
      label: 'Low severity',
      className: 'bg-[#eef0fa] text-[#505575]',
    };
  }
  return null;
}

function IncidentListRow({
  item,
  monitor,
  selected,
  onSelect,
}: {
  item: Incident;
  monitor?: Monitor;
  selected: boolean;
  onSelect: () => void;
}) {
  const { detail } = useIncident(item.id);
  const badge = getAnalysisStatusBadge(
    detail.data?.latestAnalysis,
    detail.isPending,
    detail.isError &&
      !(
        detail.error instanceof ApiError && detail.error.type === 'cancelled'
      )
  );

  const monitorName = monitor?.name ?? `Monitor #${item.monitorId}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#7545ef] ${
        selected
          ? 'bg-[#f1eeff] shadow-[inset_0_0_0_1px_rgba(117,69,239,0.16)]'
          : 'hover:bg-[#f7f8fd]'
      }`}
    >
      <div className="min-w-0">
        <div className="truncate text-[14px] font-bold text-[#11152c]">
          INC-{item.id} &middot; {monitorName}
        </div>
        <div className="mt-0.5 truncate text-[12px] text-[#505575]">
          {formatErrorType(item.lastErrorType)},{' '}
          {formatRelativeTime(item.startedAt)}
        </div>
      </div>

      <span
        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11.5px] font-semibold whitespace-nowrap ${badge.className}`}
      >
        {badge.label}
      </span>
    </button>
  );
}

function AnalysisPanel({
  item,
  monitor,
}: {
  item: Incident;
  monitor?: Monitor;
}) {
  const { detail, pending, analysis } = useIncident(item.id);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const retrySeconds = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));

  useEffect(() => {
    if (retrySeconds <= 0) return;
    const timer = window.setTimeout(() => setNow(Date.now()), 500);
    return () => window.clearTimeout(timer);
  }, [retrySeconds, now]);

  useEffect(() => {
    if (
      analysis.error instanceof ApiError &&
      analysis.error.statusCode === 429
    ) {
      const wait = analysis.error.retryAfter ?? 60;
      setNow(Date.now());
      setCooldownUntil(Date.now() + wait * 1000);
    }
  }, [analysis.error]);

  const result = detail.data?.latestAnalysis ?? null;
  const monitorName = monitor?.name ?? `Monitor #${item.monitorId}`;
  const pathLabel = monitor ? endpoint(monitor.url) || monitor.url : null;
  const statusLabel = item.status === 'OPEN' ? 'Open' : 'Resolved';
  const severity = getSeverityBadge(result?.severity ?? null);

  const visibleDetailError =
    detail.error instanceof ApiError && detail.error.type === 'cancelled'
      ? null
      : detail.error;

  const visibleMutationError =
    analysis.error instanceof ApiError && analysis.error.type === 'cancelled'
      ? null
      : analysis.error;

  const buttonDisabled =
    pending || detail.isPending || retrySeconds > 0;
  const buttonLabel = pending
    ? 'Analyzing...'
    : retrySeconds > 0
      ? `Wait ${retrySeconds}s`
      : result?.status === 'COMPLETED'
        ? 'Analyze again'
        : 'Analyze';

  return (
    <section
      aria-labelledby="ai-analysis-heading"
      className="flex flex-col rounded-2xl border border-[#eceff9] bg-white p-5 shadow-[0_6px_24px_-12px_rgba(17,21,44,0.08)] sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="ai-analysis-heading"
              className="text-[20px] font-extrabold leading-tight tracking-[-0.025em] text-[#11152c]"
            >
              INC-{item.id} &middot; {monitorName}
            </h2>
            <Link
              to={`/incidents/${item.id}`}
              aria-label={`Open full details for INC-${item.id}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#505575] transition hover:bg-[#f0f1fa] hover:text-[#5424ea]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-1 text-[13px] text-[#505575]">
            {pathLabel ? `${pathLabel} · ` : ''}
            {statusLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {severity && result?.status === 'COMPLETED' && (
            <span
              className={`inline-flex items-center rounded-full px-3 py-1.5 text-[12px] font-semibold ${severity.className}`}
            >
              {severity.label}
            </span>
          )}
          <button
            type="button"
            disabled={buttonDisabled}
            onClick={() => analysis.mutate()}
            className="inline-flex h-[40px] items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] px-5 text-[13.5px] font-semibold text-white shadow-[0_8px_18px_rgba(117,69,239,0.28)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {buttonLabel}
          </button>
        </div>
      </div>

      {/* Action error (409, 429, 503, etc.) */}
      {visibleMutationError && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] font-medium text-[#dc2626]"
        >
          {analysisError(visibleMutationError)}
        </div>
      )}

      {/* Body */}
      <div className="mt-6 flex-1 space-y-5">
        {detail.isPending ? (
          <div className="space-y-3 animate-pulse" aria-busy="true">
            <div className="h-4 w-24 rounded bg-[#eef0fa]" />
            <div className="h-4 w-full rounded bg-[#eef0fa]" />
            <div className="h-4 w-5/6 rounded bg-[#eef0fa]" />
            <div className="mt-4 h-4 w-32 rounded bg-[#eef0fa]" />
            <div className="h-4 w-3/4 rounded bg-[#eef0fa]" />
          </div>
        ) : visibleDetailError ? (
          <ErrorState
            title="Couldn’t load analysis"
            error={visibleDetailError}
            retrying={detail.isFetching}
            onRetry={() => void detail.refetch()}
          />
        ) : pending ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-[#fde68a] bg-[#fffbeb] p-4"
          >
            <p className="text-[14px] font-semibold text-[#92400e]">
              Analysis in progress...
            </p>
            <p className="mt-1 text-[13px] text-[#b45309]">
              This panel refreshes automatically every few seconds and stops
              when the analysis finishes.
            </p>
          </div>
        ) : !result ? (
          <div className="rounded-xl border border-dashed border-[#dce0f2] bg-[#f8f8fd] px-5 py-10 text-center">
            <p className="text-[14px] font-semibold text-[#11152c]">
              Not analyzed yet
            </p>
            <p className="mt-1 text-[13px] text-[#505575]">
              Select <strong>Analyze</strong> to generate possible causes and
              investigation steps for this incident.
            </p>
          </div>
        ) : result.status === 'FAILED' ? (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] p-4"
          >
            <p className="text-[14px] font-semibold text-[#dc2626]">
              Analysis failed
            </p>
            <p className="mt-1 text-[13px] text-[#b91c1c]">
              {result.errorMessage ||
                'The analysis could not be completed. Select Analyze to retry.'}
            </p>
          </div>
        ) : (
          <>
            {result.summary && (
              <div>
                <h3 className="text-[14px] font-bold text-[#11152c]">
                  Summary
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.6] text-[#3c4160]">
                  {result.summary}
                </p>
              </div>
            )}

            {result.possibleCauses?.length ? (
              <div>
                <h3 className="text-[14px] font-bold text-[#11152c]">
                  Possible causes
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] leading-[1.55] text-[#3c4160]">
                  {result.possibleCauses.map((cause, i) => (
                    <li key={i}>{cause}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {result.investigationSteps?.length ? (
              <div>
                <h3 className="text-[14px] font-bold text-[#11152c]">
                  Investigation steps
                </h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[14px] leading-[1.55] text-[#3c4160]">
                  {result.investigationSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Mandatory Disclaimer */}
      <footer className="mt-6 border-t border-[#edf0f8] pt-4 text-[12.5px] text-[#666c8e]">
        AI suggestions can be wrong. Verify them before making changes.
      </footer>
    </section>
  );
}

export default function Agents(): JSX.Element {
  const incidentsQuery = useIncidents();
  const monitorsQuery = useMonitors();
  const [searchParams, setSearchParams] = useSearchParams();

  const sortedIncidents = useMemo(() => {
    const items = incidentsQuery.data ?? [];
    return [...items].sort(
      (a, b) =>
        Date.parse(b.startedAt) - Date.parse(a.startedAt) || b.id - a.id
    );
  }, [incidentsQuery.data]);

  const monitorMap = useMemo(() => {
    const map = new Map<number, Monitor>();
    (monitorsQuery.data ?? []).forEach((m) => {
      map.set(Number(m.id), m);
    });
    return map;
  }, [monitorsQuery.data]);

  const totalPages = Math.max(1, Math.ceil(sortedIncidents.length / PAGE_SIZE));
  const rawPage = Number(searchParams.get('page') ?? 1);
  const page = Number.isInteger(rawPage)
    ? Math.min(Math.max(rawPage, 1), totalPages)
    : 1;

  const pageIncidents = useMemo(
    () => sortedIncidents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sortedIncidents, page]
  );

  const selectedParam = Number(searchParams.get('incident') ?? 0);
  const selectedIncident =
    pageIncidents.find((item) => item.id === selectedParam) ??
    pageIncidents[0] ??
    null;

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next, { replace: true });
  };

  const visibleIncidentsError =
    incidentsQuery.error instanceof ApiError &&
    incidentsQuery.error.type === 'cancelled'
      ? null
      : incidentsQuery.error;

  const isRefreshing =
    (incidentsQuery.isFetching && !incidentsQuery.isLoading) ||
    (monitorsQuery.isFetching && !monitorsQuery.isLoading);

  return (
    <div className="space-y-5 pb-4">
      {/* Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-[#11152c]">
              AI Agent
            </h1>
            <RefreshIndicator active={isRefreshing} />
          </div>
          <p className="mt-1 text-[14px] text-[#505575]">
            AI analysis of your incidents: what happened, likely causes and what
            to check.
          </p>
        </div>
      </header>

      {incidentsQuery.isLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading AI Agent"
          className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]"
        >
          <div className="h-[380px] animate-pulse rounded-2xl border border-[#eceff9] bg-white p-5">
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-12 rounded-xl bg-[#eef0fa]" />
              ))}
            </div>
          </div>
          <div className="h-[380px] animate-pulse rounded-2xl border border-[#eceff9] bg-white p-6">
            <div className="space-y-4">
              <div className="h-7 w-1/2 rounded bg-[#eef0fa]" />
              <div className="h-4 w-full rounded bg-[#eef0fa]" />
              <div className="h-4 w-5/6 rounded bg-[#eef0fa]" />
              <div className="h-4 w-2/3 rounded bg-[#eef0fa]" />
            </div>
          </div>
        </div>
      ) : visibleIncidentsError ? (
        <ErrorState
          title="Couldn’t load incidents"
          error={visibleIncidentsError}
          retrying={incidentsQuery.isFetching}
          onRetry={() => void incidentsQuery.refetch()}
        />
      ) : sortedIncidents.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-[#eceff9] bg-white px-6 py-16 text-center shadow-[0_6px_24px_-12px_rgba(17,21,44,0.08)]">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#efeaff] text-[#7545ef]"
          >
            <Bot className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-[17px] font-bold text-[#11152c]">
            No incidents to analyze
          </h2>
          <p className="mt-1 max-w-md text-[13.5px] text-[#505575]">
            When a monitor fails enough checks to open an incident, it will
            appear here for AI analysis.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to={ROUTES.MONITORS}
              className="inline-flex h-[40px] items-center rounded-xl border border-[#dce0f2] bg-white px-4 text-[13.5px] font-semibold text-[#11152c] no-underline hover:bg-[#f8f8fd] hover:no-underline"
            >
              View monitors
            </Link>
            <Link
              to={ROUTES.INCIDENTS}
              className="inline-flex h-[40px] items-center rounded-xl bg-[linear-gradient(135deg,#8b5cf6_0%,#7545ef_50%,#5424ea_100%)] px-4 text-[13.5px] font-semibold text-white no-underline hover:brightness-105 hover:no-underline"
            >
              Open incidents
            </Link>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]">
          {/* Left Panel: Incidents List (8 per page, newest first) */}
          <section
            aria-labelledby="ai-incidents-heading"
            className="rounded-2xl border border-[#eceff9] bg-white p-5 shadow-[0_6px_24px_-12px_rgba(17,21,44,0.08)]"
          >
            <h2
              id="ai-incidents-heading"
              className="text-[17px] font-bold text-[#11152c]"
            >
              Incidents
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#505575]">
              Select one to see its analysis.
            </p>

            <div className="mt-4 divide-y divide-[#f0f2fa]">
              {pageIncidents.map((item) => (
                <div key={item.id} className="py-1 first:pt-0 last:pb-0">
                  <IncidentListRow
                    item={item}
                    monitor={monitorMap.get(item.monitorId)}
                    selected={selectedIncident?.id === item.id}
                    onSelect={() =>
                      updateParams({ incident: String(item.id) })
                    }
                  />
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-[#edf0f8] pt-3 text-[12.5px] text-[#505575]">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() =>
                    updateParams({
                      page: page - 1 > 1 ? String(page - 1) : null,
                      incident: null,
                    })
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e7f4] bg-white text-[#11152c] transition hover:bg-[#f4f5fc] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() =>
                    updateParams({
                      page: String(page + 1),
                      incident: null,
                    })
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e7f4] bg-white text-[#11152c] transition hover:bg-[#f4f5fc] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>

          {/* Right Panel: Selected Incident AI Analysis */}
          {selectedIncident && (
            <AnalysisPanel
              key={selectedIncident.id}
              item={selectedIncident}
              monitor={monitorMap.get(selectedIncident.monitorId)}
            />
          )}
        </div>
      )}
    </div>
  );
}
