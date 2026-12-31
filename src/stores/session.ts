import { createStore } from 'zustand/vanilla';
import { queryClient } from '@/lib/queryClient';
import { useMonitorStore } from './useMonitorStore';
import type { IUser } from '@/interface';
import type { Session } from '@/api/contracts';

interface State {
  role: Session['type'] | null;
  user: IUser | null;
  loading: boolean;
  generation: number;
  notice: string;
}
export const session = createStore<State>(() => ({
  user: null,
  role: null,
  loading: true,
  generation: 0,
  notice: '',
}));
export function clearSession() {
  session.setState((s) => ({
    user: null,
    role: null,
    loading: false,
    generation: s.generation + 1,
    notice: '',
  }));
  void queryClient.cancelQueries();
  queryClient.clear();
  useMonitorStore.setState(useMonitorStore.getInitialState());
}
