import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useMonitor, row, updateMonitor } from '@/hooks/useMonitors';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import type { MonitorInput } from '@/api/contracts';
import type { Monitor } from '@/constants/monitors.constant';
import { defaults } from '@/constants/monitors.constant';
import { Skeleton, Missing } from '@/components/Monitoring';
import ErrorState from '@/components/Base/ErrorState';
import Controls from '@/components/Monitoring/Controls';
import { useMonitorStore } from '@/stores/useMonitorStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { ApiError } from '@/utils/api-error.utils';

const INTERVAL_OPTIONS = [
  { label: '1 min', seconds: 60 },
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
  { label: '15 min', seconds: 900 },
  { label: '30 min', seconds: 1800 },
  { label: '1 hour', seconds: 3600 },
  { label: '6 hours', seconds: 21600 },
  { label: '24 hours', seconds: 86400 },
];

interface MonitorFormValues {
  name: string;
  url: string;
  method: 'GET' | 'HEAD';
  intervalSeconds: number;
  timeoutSeconds: number;
  expectedStatusMin: number;
  expectedStatusMax: number;
  failureThreshold: number;
}

const ADVANCED_FIELDS = new Set([
  'timeoutMs',
  'timeoutSeconds',
  'expectedStatusMin',
  'expectedStatusMax',
  'failureThreshold',
]);

export default function MonitorForm() {
  const { id } = useParams();
  const query = useMonitor(id);

  if (id && query.isLoading) return <Skeleton />;
  if (id && query.error) {
    if (query.error instanceof ApiError && query.error.statusCode === 404) {
      return <Missing />;
    }
    return (
      <ErrorState
        title="Couldn’t load monitor"
        error={query.error}
        retrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (id && !query.data) return <Missing />;

  return (
    <Editor key={id ?? 'new'} m={query.data ? row(query.data) : undefined} />
  );
}

function Editor({ m }: { m?: Monitor }) {
  const id = m?.id;
  const client = useQueryClient();
  const navigate = useNavigate();
  const defaultIntervalSeconds = usePreferencesStore(
    (s) => s.defaultIntervalSeconds
  );
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const initialValues = useMemo<MonitorFormValues>(
    () =>
      m
        ? {
            name: m.name,
            url: m.url,
            method: m.method === 'HEAD' ? 'HEAD' : 'GET',
            intervalSeconds: Math.round(m.interval * 60),
            timeoutSeconds: Math.round(m.timeout / 1000),
            expectedStatusMin: m.low,
            expectedStatusMax: m.high,
            failureThreshold: m.threshold,
          }
        : {
            name: '',
            url: '',
            method: 'GET',
            intervalSeconds: defaultIntervalSeconds || defaults.interval * 60,
            timeoutSeconds: Math.round(defaults.timeout / 1000),
            expectedStatusMin: defaults.low,
            expectedStatusMax: defaults.high,
            failureThreshold: defaults.threshold,
          },
    [m, defaultIntervalSeconds]
  );

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isDirty },
  } = useForm<MonitorFormValues>({
    defaultValues: initialValues,
  });

  const watched = watch();

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const toPayload = (v: MonitorFormValues): MonitorInput => ({
    name: v.name.trim(),
    url: v.url.trim(),
    method: v.method,
    intervalSeconds: Number(v.intervalSeconds),
    timeoutMs: Math.round(Number(v.timeoutSeconds) * 1000),
    expectedStatusMin: Number(v.expectedStatusMin),
    expectedStatusMax: Number(v.expectedStatusMax),
    failureThreshold: Number(v.failureThreshold),
  });

  const save = useMutation({
    mutationFn: (input: Partial<MonitorInput>) =>
      id
        ? api.editMonitor(Number(id), input)
        : api.createMonitor(input as MonitorInput),
    onSuccess: (result) => {
      updateMonitor(client, String(result.id), result);
      void client.invalidateQueries({ queryKey: queryKeys.monitors });
      void client.invalidateQueries({ queryKey: queryKeys.monitor(result.id) });
      useMonitorStore.setState({
        notice: id ? 'Monitor updated.' : 'Monitor created.',
      });
      navigate('/monitors/' + result.id);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      if (err instanceof ApiError && err.fieldErrors) {
        let openAdv = false;
        Object.entries(err.fieldErrors).forEach(([field, msgs]) => {
          const msg = msgs[0];
          if (!msg) return;
          if (ADVANCED_FIELDS.has(field)) openAdv = true;
          const mappedField =
            field === 'timeoutMs' ? 'timeoutSeconds' : field;
          if (
            mappedField === 'name' ||
            mappedField === 'url' ||
            mappedField === 'method' ||
            mappedField === 'intervalSeconds' ||
            mappedField === 'timeoutSeconds' ||
            mappedField === 'expectedStatusMin' ||
            mappedField === 'expectedStatusMax' ||
            mappedField === 'failureThreshold'
          ) {
            setError(mappedField, { message: msg });
          }
        });
        if (openAdv) setAdvancedOpen(true);
      }
      setSubmitError(
        err instanceof Error ? err.message : 'Could not save monitor.'
      );
    },
  });

  const onSubmit = (values: MonitorFormValues) => {
    setSubmitError('');
    const next = toPayload(values);
    if (m) {
      const prev = toPayload(initialValues);
      const diff: Partial<MonitorInput> = {};
      (Object.keys(next) as (keyof MonitorInput)[]).forEach((key) => {
        if (next[key] !== prev[key]) {
          (diff as Record<string, unknown>)[key] = next[key];
        }
      });
      if (!Object.keys(diff).length) {
        setSubmitError('No changes to save.');
        return;
      }
      save.mutate(diff);
      return;
    }
    save.mutate(next);
  };

  if (id && !m) return <Missing />;

  return (
    <>
      <header className="heading">
        <div className="crumb">
          <Link to="/monitors">Monitors</Link> /{' '}
          {m ? (
            <>
              <Link to={'/monitors/' + id}>{m.name}</Link> / Edit
            </>
          ) : (
            'New'
          )}
        </div>
        <h1>{m ? 'Edit ' + m.name : 'Add monitor'}</h1>
        <p>
          {m
            ? 'Changes apply from the next check.'
            : 'We’ll run the first check shortly after you save.'}
        </p>
      </header>
      <div className="columns editor">
        <div>
          <form
            id="monitor-editor"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            <section className="panel pad stack">
              <h2>Endpoint</h2>
              <label htmlFor="monitor-name">
                Name
                <input
                  id="monitor-name"
                  placeholder="Payments API"
                  aria-invalid={!!errors.name}
                  {...register('name', {
                    required: 'Enter a name.',
                    validate: (v) =>
                      v.trim().length >= 1 && v.trim().length <= 100
                        ? true
                        : 'Name must be 1 to 100 characters.',
                  })}
                />
                {errors.name ? (
                  <small className="invalid" role="alert">
                    {errors.name.message}
                  </small>
                ) : (
                  <small>1 to 100 characters.</small>
                )}
              </label>

              <div className="pair endpoint">
                <label htmlFor="monitor-method">
                  Method
                  <select id="monitor-method" {...register('method')}>
                    <option value="GET">GET</option>
                    <option value="HEAD">HEAD</option>
                  </select>
                </label>
                <label htmlFor="monitor-url">
                  URL
                  <input
                    id="monitor-url"
                    type="url"
                    placeholder="https://api.acme.dev/payments/health"
                    aria-invalid={!!errors.url}
                    {...register('url', {
                      required: 'Enter an API URL.',
                      validate: (v) => {
                        try {
                          const parsed = new URL(v.trim());
                          if (!['http:', 'https:'].includes(parsed.protocol)) {
                            return 'Only http and https URLs are allowed.';
                          }
                          return true;
                        } catch {
                          return 'Enter a valid http or https URL.';
                        }
                      },
                    })}
                  />
                  {errors.url ? (
                    <small className="invalid" role="alert">
                      {errors.url.message}
                    </small>
                  ) : (
                    <small>
                      Use a public http or https address. HTTPS is recommended.
                    </small>
                  )}
                </label>
              </div>

              <label htmlFor="monitor-interval">
                Check interval
                <select
                  id="monitor-interval"
                  {...register('intervalSeconds', { valueAsNumber: true })}
                >
                  {INTERVAL_OPTIONS.map((opt) => (
                    <option key={opt.seconds} value={opt.seconds}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </section>

            <section className="panel pad stack">
              <button
                type="button"
                className="between w-full text-left font-semibold"
                aria-expanded={advancedOpen}
                onClick={() => setAdvancedOpen((o) => !o)}
              >
                <span>Advanced settings</span>
                <span>{advancedOpen ? 'Hide' : 'Show'}</span>
              </button>

              {advancedOpen && (
                <div className="pair">
                  <label htmlFor="monitor-timeout">
                    Timeout (seconds)
                    <input
                      id="monitor-timeout"
                      type="number"
                      min={1}
                      max={10}
                      aria-invalid={!!errors.timeoutSeconds}
                      {...register('timeoutSeconds', {
                        valueAsNumber: true,
                        required: 'Timeout is required.',
                        min: { value: 1, message: 'Minimum is 1 second.' },
                        max: { value: 10, message: 'Maximum is 10 seconds.' },
                      })}
                    />
                    {errors.timeoutSeconds && (
                      <small className="invalid" role="alert">
                        {errors.timeoutSeconds.message}
                      </small>
                    )}
                  </label>

                  <label htmlFor="monitor-threshold">
                    Failure threshold
                    <input
                      id="monitor-threshold"
                      type="number"
                      min={1}
                      max={10}
                      aria-invalid={!!errors.failureThreshold}
                      {...register('failureThreshold', {
                        valueAsNumber: true,
                        required: 'Failure threshold is required.',
                        min: { value: 1, message: 'Minimum is 1.' },
                        max: { value: 10, message: 'Maximum is 10.' },
                      })}
                    />
                    {errors.failureThreshold ? (
                      <small className="invalid" role="alert">
                        {errors.failureThreshold.message}
                      </small>
                    ) : (
                      <small>Consecutive failed checks (1–10).</small>
                    )}
                  </label>

                  <label htmlFor="monitor-status-min">
                    Expected status min
                    <input
                      id="monitor-status-min"
                      type="number"
                      min={100}
                      max={599}
                      aria-invalid={!!errors.expectedStatusMin}
                      {...register('expectedStatusMin', {
                        valueAsNumber: true,
                        required: 'Minimum status is required.',
                        min: { value: 100, message: 'Minimum is 100.' },
                        max: { value: 599, message: 'Maximum is 599.' },
                      })}
                    />
                    {errors.expectedStatusMin && (
                      <small className="invalid" role="alert">
                        {errors.expectedStatusMin.message}
                      </small>
                    )}
                  </label>

                  <label htmlFor="monitor-status-max">
                    Expected status max
                    <input
                      id="monitor-status-max"
                      type="number"
                      min={100}
                      max={599}
                      aria-invalid={!!errors.expectedStatusMax}
                      {...register('expectedStatusMax', {
                        valueAsNumber: true,
                        required: 'Maximum status is required.',
                        min: { value: 100, message: 'Minimum is 100.' },
                        max: { value: 599, message: 'Maximum is 599.' },
                        validate: (val) =>
                          val >= Number(watched.expectedStatusMin) ||
                          'Max status must be at least min status.',
                      })}
                    />
                    {errors.expectedStatusMax && (
                      <small className="invalid" role="alert">
                        {errors.expectedStatusMax.message}
                      </small>
                    )}
                  </label>
                </div>
              )}
            </section>

            {submitError && (
              <div className="alert" role="alert">
                {submitError}
              </div>
            )}
          </form>
          <div className="actions formActions">
            {m && <Controls m={m} mode="edit" />}
            <Link className="btn" to={m ? '/monitors/' + id : '/monitors'}>
              Cancel
            </Link>
            <button
              className="btn primary"
              disabled={save.isPending || (!!m && !isDirty)}
              form="monitor-editor"
            >
              {save.isPending
                ? 'Saving...'
                : m
                  ? 'Save changes'
                  : 'Create monitor'}
            </button>
          </div>
        </div>
        <section className="panel pad stack">
          <h2>How this monitor will behave</h2>
          <div>
            A <b>{watched.method}</b> request is sent every{' '}
            <b>{watched.intervalSeconds} seconds</b>. It succeeds if the status
            is{' '}
            <b>
              {watched.expectedStatusMin}–{watched.expectedStatusMax}
            </b>{' '}
            within <b>{watched.timeoutSeconds} seconds</b>.
          </div>
          <div>
            After{' '}
            <b>
              {watched.failureThreshold} failure
              {watched.failureThreshold !== 1 && 's'}
            </b>{' '}
            in a row, an incident opens. One successful check resolves it.
          </div>
          <div className="alert info">
            Private or internal network addresses are validated and rejected by
            the backend.
          </div>
        </section>
      </div>
    </>
  );
}
