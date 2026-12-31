import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateMonitor } from '@/hooks/useMonitors';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import ConfirmDialog from '@/components/Base/ConfirmDialog';
import type { Monitor } from '@/constants/monitors.constant';
import { useMonitorStore } from '@/stores/useMonitorStore';
import { ApiError } from '@/utils/api-error.utils';

export default function Controls({
  m,
  mode = 'list',
}: {
  m: Monitor;
  mode?: 'list' | 'detail' | 'edit';
}) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const [confirmName, setConfirmName] = useState('');
  const [pauseOpen, setPauseOpen] = useState(false);

  const mutation = useMutation({
    mutationFn: async (op: 'delete' | 'pause' | 'resume') => {
      if (op === 'delete') return api.deleteMonitor(Number(m.id));
      return api[op](Number(m.id));
    },
    retry: false,
    onSuccess: (result, op) => {
      deleteDialogRef.current?.close();
      setPauseOpen(false);
      if (op === 'delete') {
        updateMonitor(client, m.id);
        void client.invalidateQueries({ queryKey: queryKeys.monitors });
        useMonitorStore.setState({ notice: 'Monitor deleted.' });
        navigate('/monitors', { replace: true });
        return;
      }
      if (result) {
        updateMonitor(client, m.id, result);
        void client.invalidateQueries({ queryKey: queryKeys.monitors });
        void client.invalidateQueries({ queryKey: queryKeys.monitor(m.id) });
        useMonitorStore.setState({
          notice: op === 'pause' ? 'Monitor paused.' : 'Monitor resumed.',
        });
      }
    },
    onError: (err) => {
      setPauseOpen(false);
      if (err instanceof ApiError && err.type === 'cancelled') return;
      useMonitorStore.setState({
        notice: err instanceof Error ? err.message : 'Action failed.',
      });
    },
  });

  const paused = m.status === 'Paused';
  const visibleError =
    mutation.error instanceof ApiError && mutation.error.type === 'cancelled'
      ? null
      : mutation.error;

  return (
    <div className={'actions controls ' + mode}>
      {mode !== 'edit' && (
        <>
          <button
            type="button"
            className="btn"
            disabled={mutation.isPending}
            onClick={() =>
              paused ? mutation.mutate('resume') : setPauseOpen(true)
            }
          >
            {mutation.isPending
              ? 'Working...'
              : paused
                ? 'Resume'
                : 'Pause'}
          </button>
          <Link className="btn" to={'/monitors/' + m.id + '/edit'}>
            {mode === 'detail' ? 'Edit settings' : 'Edit'}
          </Link>
        </>
      )}
      <button
        type="button"
        className="btn danger"
        disabled={mutation.isPending}
        onClick={() => {
          setConfirmName('');
          deleteDialogRef.current?.showModal();
        }}
      >
        {mode === 'edit' ? 'Delete monitor' : 'Delete'}
      </button>
      {visibleError && <span role="alert">{visibleError.message}</span>}

      <ConfirmDialog
        open={pauseOpen}
        title="Pause monitoring?"
        description={`Scheduled checks for ${m.name} will stop until you resume. Pausing never marks an open incident as recovered.`}
        confirmLabel="Pause"
        pending={mutation.isPending}
        onCancel={() => setPauseOpen(false)}
        onConfirm={() => mutation.mutate('pause')}
      />

      <dialog ref={deleteDialogRef} aria-labelledby={'delete-' + m.id}>
        <h2 id={'delete-' + m.id}>Delete {m.name}?</h2>
        <p>
          Checks stop immediately. Its check history is permanently deleted.
          This can’t be undone.
        </p>
        <div className="alert warning">
          To stop checks and keep the history, pause the monitor.
        </div>
        <label>
          Type <code>{m.name}</code> to confirm
          <input
            placeholder="Monitor name"
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
          />
        </label>
        {visibleError && <p role="alert">{visibleError.message}</p>}
        <div className="actions">
          <button
            type="button"
            className="btn"
            disabled={mutation.isPending}
            onClick={() => deleteDialogRef.current?.close()}
          >
            Cancel
          </button>
          {!paused && (
            <button
              className="btn"
              type="button"
              disabled={mutation.isPending}
              onClick={() => {
                deleteDialogRef.current?.close();
                setPauseOpen(true);
              }}
            >
              Pause instead
            </button>
          )}
          <button
            type="button"
            className="btn confirm"
            disabled={mutation.isPending || confirmName !== m.name}
            onClick={() => mutation.mutate('delete')}
          >
            {mutation.isPending ? 'Deleting...' : 'Delete monitor'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
