import {
  Box,
  X,
  ArrowRight,
  Layers,
  CodeXml,
  Link2,
  Info,
  Tag,
  FileText,
  Upload,
  Mail,
  ChevronDown,
} from 'lucide-react';
import Monitors from '../Monitors';
import {
  monitorEnvironments,
  monitorTypes,
  type MonitorDetails,
} from '@/api/contracts';
import './wizard.css';
import { useRef, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useMonitor, row, updateMonitor } from '@/hooks/useMonitors';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import { validateEndpoint } from './validateEndpoint';
import type { MonitorInput, Check } from '@/api/contracts';
import type { Monitor } from '@/constants/monitors.constant';
import { defaults } from '@/constants/monitors.constant';
import { Skeleton, Missing } from '@/components/Monitoring';
import ErrorState from '@/components/Base/ErrorState';
import { useMonitorStore } from '@/stores/useMonitorStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { ApiError } from '@/utils/api-error.utils';

interface MonitorFormValues extends Omit<MonitorDetails, 'description'> {
  description: string;
  name: string;
  url: string;
  method: 'GET' | 'HEAD';
  intervalSeconds: number;
  timeoutSeconds: number;
  expectedStatusMin: number;
  expectedStatusMax: number;
  failureThreshold: number;
}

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
  const [advanced, setAdvanced] = useState(false);
  const [saved, setSaved] = useState<{
    name: string;

    check?: Check;
    error?: string;
  }>();
  const dialog = useRef<HTMLDialogElement>(null);
  const [tag, setTag] = useState('');
  const close = () => {
    if (!dirty || window.confirm('Discard unsaved monitor changes?'))
      navigate('/monitors', { replace: true });
  };
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  const [submitError, setSubmitError] = useState('');

  const initialValues = useMemo<MonitorFormValues>(
    () =>
      m
        ? {
            environment: m.environment ?? 'Production',
            type: m.type ?? 'REST API',
            tags: m.tags ?? [],
            description: m.description ?? '',
            name: m.name,
            url: m.url,
            method: m.method === 'HEAD' ? 'HEAD' : 'GET',
            intervalSeconds: Math.round(m.interval * 60),
            timeoutSeconds: m.timeout / 1000,
            expectedStatusMin: m.low,
            expectedStatusMax: m.high,
            failureThreshold: m.threshold,
          }
        : {
            environment: 'Production',
            type: 'REST API',
            tags: [],
            description: '',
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
    reset,
    register,
    setValue,

    handleSubmit,
    watch,
    setError,
    formState: { errors, isDirty },
  } = useForm<MonitorFormValues>({
    mode: 'onBlur',
    defaultValues: initialValues,
  });

  const [params] = useSearchParams();
  const [importError, setImportError] = useState('');
  const [fileName, setFileName] = useState('');
  async function importFile(file: File) {
    try {
      const input = JSON.parse(await file.text());
      if (
        typeof input?.name !== 'string' ||
        typeof input.url !== 'string' ||
        (input.environment !== undefined &&
          !monitorEnvironments.includes(input.environment)) ||
        (input.type !== undefined && !monitorTypes.includes(input.type)) ||
        (input.tags !== undefined &&
          (!Array.isArray(input.tags) ||
            input.tags.length > 10 ||
            input.tags.some(
              (t: unknown) => typeof t !== 'string' || t.length > 30
            ))) ||
        (input.description != null &&
          (typeof input.description !== 'string' ||
            input.description.length > 200)) ||
        !['HEAD', 'GET', undefined].includes(input.method)
      )
        throw Error();
      function integer(
        key: keyof MonitorInput,
        fallback: number,
        min: number,
        max: number
      ) {
        const n = input[key] === undefined ? fallback : input[key];
        if (!Number.isInteger(n) || n < min || n > max) throw Error();
        return Number(n);
      }
      reset(
        {
          environment: input.environment ?? 'Production',
          type: input.type ?? 'REST API',
          tags: input.tags ?? [],
          description: input.description ?? '',
          name: input.name,
          url: input.url,
          method: input.method ?? 'GET',
          intervalSeconds: integer('intervalSeconds', 300, 60, 86400),
          timeoutSeconds: integer('timeoutMs', 5000, 1000, 10000) / 1000,
          failureThreshold: integer('failureThreshold', 3, 1, 10),
          expectedStatusMin: integer('expectedStatusMin', 200, 100, 599),
          expectedStatusMax: integer('expectedStatusMax', 299, 100, 599),
        },
        { keepDefaultValues: true }
      );

      setTag('');
      setImportError('');
    } catch {
      setImportError(
        'Choose a valid monitor JSON object with name, URL and supported settings.'
      );
    }
  }
  const watched = watch();
  const tags =
    tag.trim() && !watched.tags.includes(tag.trim())
      ? [...watched.tags, tag.trim()]
      : watched.tags;
  function addTag() {
    if (tags.length > 10 || tag.trim().length > 30) return;
    setValue('tags', tags, { shouldDirty: true });
    setTag('');
  }
  const dirty = !saved && (isDirty || !!tag.trim());

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const toPayload = (v: MonitorFormValues): MonitorInput => ({
    environment: v.environment,
    type: v.type,
    tags: v.tags,
    description: v.description.trim() ? v.description : null,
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
    onSuccess: async (result) => {
      updateMonitor(client, String(result.id), result);
      if (!id) {
        const initial = {
          name: result.name,
        };
        setSaved(initial);
        try {
          const { monitor, check } = await api.checkNow(result.id);
          updateMonitor(client, String(result.id), monitor);
          setSaved({ ...initial, check });
        } catch (err) {
          setSaved({
            ...initial,
            error:
              err instanceof Error && err.message
                ? err.message
                : 'No response received.',
          });
        }
        return;
      }
      void client.invalidateQueries({ queryKey: queryKeys.monitors });
      void client.invalidateQueries({ queryKey: queryKeys.monitor(result.id) });
      useMonitorStore.setState({
        notice:
          m && (m.url !== result.url || m.method !== result.method)
            ? 'Endpoint changed. Status pending until the next check.'
            : 'Monitor updated.',
      });
      navigate('/monitors', { replace: true });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.type === 'cancelled') return;
      if (
        err instanceof ApiError &&
        err.statusCode === 400 &&
        (err.fieldErrors?.url ||
          /private|restricted|localhost|blocked|public (?:ip|url)|dns/i.test(
            err.message
          ))
      ) {
        setError(
          'url',
          { message: err.fieldErrors?.url?.[0] || err.message },
          { shouldFocus: true }
        );
        return;
      }
      if (err instanceof ApiError && err.fieldErrors) {
        Object.entries(err.fieldErrors).forEach(([field, msgs]) => {
          const msg = msgs[0];
          if (!msg) return;

          const mappedField = field === 'timeoutMs' ? 'timeoutSeconds' : field;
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
            if (mappedField !== 'name' && mappedField !== 'url')
              setAdvanced(true);
            setError(mappedField, { message: msg });
          }
        });
      }
      setSubmitError(
        err instanceof Error ? err.message : 'Could not save monitor.'
      );
    },
  });

  const onSubmit = (values: MonitorFormValues) => {
    if (saved || save.isPending) return;
    setSubmitError('');
    if (
      ![
        values.failureThreshold,
        values.expectedStatusMin,
        values.expectedStatusMax,
      ].every(Number.isInteger) ||
      values.expectedStatusMin > values.expectedStatusMax
    ) {
      setSubmitError(
        'Use whole numbers for the failure threshold and status codes. Minimum status must not exceed maximum.'
      );
      return;
    }
    if (
      tags.length > 10 ||
      tags.some((t) => t.length > 30) ||
      values.description.length > 200
    ) {
      setAdvanced(true);
      setSubmitError(
        'Use up to 10 tags of 30 characters each and a description of up to 200 characters.'
      );
      return;
    }
    const next = toPayload({ ...values, tags });
    if (m) {
      const prev = toPayload(initialValues);
      const diff: Partial<MonitorInput> = {};
      (Object.keys(next) as (keyof MonitorInput)[]).forEach((key) => {
        if (
          key === 'tags'
            ? JSON.stringify(next.tags) !== JSON.stringify(prev.tags)
            : next[key] !== prev[key]
        ) {
          (diff as Record<string, unknown>)[key] = next[key];
        }
      });
      if (!Object.keys(diff).length) {
        navigate('/monitors', { replace: true });
        return;
      }
      save.mutate(diff);
      return;
    }
    save.mutate(next);
  };

  const numberField = (
    key:
      | 'intervalSeconds'
      | 'timeoutSeconds'
      | 'expectedStatusMin'
      | 'expectedStatusMax'
      | 'failureThreshold',
    label: string,
    min: number,
    max: number
  ) => (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={key === 'timeoutSeconds' ? 0.001 : 1}
        {...register(key, {
          valueAsNumber: true,
          validate: (value) => {
            if (!Number.isFinite(value) || value < min || value > max)
              return 'Enter a value from ' + min + ' to ' + max + '.';
            if (
              key === 'timeoutSeconds'
                ? Number(value.toFixed(3)) !== value
                : !Number.isInteger(value)
            )
              return key === 'timeoutSeconds'
                ? 'Use up to three decimals.'
                : 'Enter a whole number.';
            if (
              key === 'expectedStatusMax' &&
              value < watched.expectedStatusMin
            )
              return 'Maximum must be at least the minimum.';
            return true;
          },
        })}
      />
      {errors[key] && <small role="alert">{errors[key].message}</small>}
    </label>
  );
  return (
    <>
      <Monitors />
      <dialog
        className="monitor-wizard"
        ref={dialog}
        aria-labelledby="wizard-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!save.isPending) close();
        }}
      >
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit, (invalid) => {
            if (
              Object.keys(invalid).some(
                (key) => key !== 'name' && key !== 'url'
              )
            )
              setAdvanced(true);
          })}
        >
          <div className="wizard-header">
            <span className="wizard-logo">
              <Box size={20} />
            </span>
            <div>
              <h1 id="wizard-title">{id ? 'Edit' : 'Add'} Monitor</h1>
              <p>
                {id
                  ? 'Update how this API is monitored.'
                  : 'Create a new API monitor to check uptime, performance, and availability.'}
              </p>
            </div>
            <button
              type="button"
              disabled={save.isPending}
              aria-label="Close"
              onClick={close}
            >
              <X size={18} />
            </button>
          </div>

          {saved ? (
            <div className="check-result" role="status">
              <h2>Monitor saved</h2>
              <p>{saved.name}</p>
              {saved.check ? (
                <>
                  <strong>
                    {saved.check.success
                      ? 'First check passed'
                      : 'First check failed'}
                  </strong>
                  <p>
                    Status code: {saved.check.statusCode ?? 'No response'}{' '}
                    &middot; Response time:{' '}
                    {saved.check.responseTimeMs == null
                      ? 'Unavailable'
                      : saved.check.responseTimeMs + ' ms'}
                  </p>
                  {!saved.check.success && (
                    <p>{saved.check.errorMessage || saved.check.errorType}</p>
                  )}
                </>
              ) : (
                <p>
                  {saved.error
                    ? 'First check failed. ' + saved.error
                    : 'Running first check...'}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="wizard-body">
                <fieldset disabled={save.isPending} className="wizard-fields">
                  <div>
                    {' '}
                    {!id && params.get('import') === 'json' && (
                      <label>
                        Import a monitor JSON file
                        <span className="monitor-file-picker">
                          <span
                            className="monitor-file-button"
                            aria-hidden="true"
                          >
                            <Upload /> Choose JSON file
                          </span>
                          <span
                            className="truncate"
                            title={fileName}
                            aria-live="polite"
                          >
                            {fileName || 'No file selected'}
                          </span>
                          <input
                            type="file"
                            aria-label="Choose JSON file"
                            accept=".json,application/json"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setFileName(file.name);
                              void importFile(file);
                            }}
                          />
                        </span>
                        {importError && (
                          <small role="alert">{importError}</small>
                        )}
                      </label>
                    )}
                    <label>
                      Monitor Name <em>*</em>
                      <span>
                        <Mail />
                        <input
                          placeholder="e.g. User Service API"
                          maxLength={100}
                          {...register('name', {
                            validate: (v) =>
                              (!!v.trim() && v.trim().length <= 100) ||
                              'Enter a monitor name of 1 to 100 characters.',
                          })}
                        />
                      </span>
                      {errors.name && (
                        <small role="alert">{errors.name.message}</small>
                      )}
                    </label>
                    <label>
                      API Endpoint (URL) <em>*</em>
                      <span>
                        <Link2 />
                        <input
                          type="url"
                          placeholder="https://api.example.com/v1/users"
                          {...register('url', {
                            validate: validateEndpoint,
                          })}
                        />
                      </span>
                      {errors.url && (
                        <small role="alert">{errors.url.message}</small>
                      )}
                    </label>
                    <button
                      type="button"
                      className="advanced-toggle"
                      aria-expanded={advanced}
                      aria-controls="advanced-fields"
                      onClick={() => setAdvanced(!advanced)}
                    >
                      Advanced <ChevronDown size={16} />
                    </button>
                  </div>
                  <div id="advanced-fields" hidden={!advanced}>
                    <div className="wizard-pair method-tags">
                      <label>
                        HTTP Method
                        <select {...register('method')}>
                          <option>GET</option>
                          <option>HEAD</option>
                        </select>
                      </label>
                      <div>
                        <label htmlFor="new-tag">
                          Tags <b>(optional)</b>
                        </label>
                        <div className="wizard-tags">
                          {watched.tags.map((t, i) => (
                            <button
                              type="button"
                              key={i}
                              onClick={() =>
                                setValue(
                                  'tags',
                                  watched.tags.filter(
                                    (_, index) => index !== i
                                  ),
                                  { shouldDirty: true }
                                )
                              }
                            >
                              {t}
                              <X size={11} />
                            </button>
                          ))}
                          <input
                            id="new-tag"
                            disabled={watched.tags.length >= 10}
                            value={tag}
                            maxLength={30}
                            onChange={(e) => setTag(e.target.value)}
                            onBlur={addTag}
                            onKeyDown={(e) => {
                              if (['Enter', ','].includes(e.key)) {
                                e.preventDefault();
                                addTag();
                              }
                            }}
                            placeholder={
                              watched.tags.length >= 10
                                ? '10 tags max'
                                : 'Add tag...'
                            }
                          />
                        </div>
                      </div>
                    </div>
                    <div className="wizard-pair">
                      {' '}
                      {numberField(
                        'intervalSeconds',
                        'Interval (seconds)',
                        60,
                        86400
                      )}
                      {numberField(
                        'timeoutSeconds',
                        'Timeout (seconds)',
                        1,
                        10
                      )}
                    </div>
                    <div className="wizard-pair">
                      {numberField(
                        'expectedStatusMin',
                        'Minimum status',
                        100,
                        599
                      )}
                      {numberField(
                        'expectedStatusMax',
                        'Maximum status',
                        100,
                        599
                      )}
                    </div>

                    {numberField(
                      'failureThreshold',
                      'Failure threshold',
                      1,
                      10
                    )}
                    <div className="wizard-pair">
                      <label>
                        Environment
                        <span>
                          <Layers />
                          <select {...register('environment')}>
                            {' '}
                            {monitorEnvironments.map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        </span>
                      </label>
                      <label>
                        API Type
                        <span>
                          <CodeXml />
                          <select {...register('type')}>
                            {' '}
                            {monitorTypes.map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        </span>
                      </label>
                    </div>
                    <label>
                      Description <b>(optional)</b>
                      <span>
                        <FileText />
                        <textarea
                          maxLength={200}
                          placeholder="e.g. Monitors the user service health and response time."
                          {...register('description')}
                        />
                      </span>
                    </label>
                    <p className="text-right">
                      {watched.description.length} / 200
                    </p>
                  </div>
                </fieldset>{' '}
                <div>
                  <div className="wizard-preview">
                    <h3>Monitor Preview</h3>
                    <p>A quick summary of your monitor configuration.</p>
                    <div className="wizard-card">
                      <div className="flex gap-2">
                        <span className="wizard-logo">
                          <Box size={19} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <strong>{watched.name || 'New monitor'}</strong>
                          <p>
                            <b>{watched.method}</b>{' '}
                            {watched.url || 'Enter an endpoint'}
                          </p>
                        </div>
                        <span className="wizard-status">
                          {m?.status ?? 'Draft'}
                        </span>
                      </div>
                      <div className="wizard-row">
                        <Layers /> Environment
                        <strong>{watched.environment}</strong>
                      </div>
                      <div className="wizard-row">
                        <CodeXml /> Type<strong>{watched.type}</strong>
                      </div>
                      <div className="wizard-row">
                        <Tag /> Tags
                        <strong>
                          {tags.length
                            ? tags.map((t, i) => <b key={i}>{t}</b>)
                            : 'None'}
                        </strong>
                      </div>
                    </div>
                    {watched.description && <p>{watched.description}</p>}
                  </div>
                  <div className="wizard-tip">
                    <Info size={18} />
                    <div>
                      <strong>Email alerts</strong>
                      <p>
                        You will receive alerts at your account email when this
                        monitor goes down and when it recovers.
                      </p>{' '}
                    </div>
                  </div>
                </div>
              </div>
              {submitError && <small role="alert">{submitError}</small>}
            </>
          )}
          <div className="wizard-footer">
            {saved ? (
              <button type="button" onClick={close} disabled={save.isPending}>
                Done
              </button>
            ) : (
              <>
                <button type="button" disabled={save.isPending} onClick={close}>
                  Cancel
                </button>
                <button type="submit" disabled={save.isPending}>
                  {save.isPending
                    ? 'Saving...'
                    : id
                      ? 'Save Changes'
                      : 'Create Monitor'}
                  <ArrowRight size={15} />
                </button>
              </>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}
