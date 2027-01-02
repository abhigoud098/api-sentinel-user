import { session } from '@/stores/session';

export const emptyDetails = {
  environment: 'Production',
  type: 'REST API',
  tags: [] as string[],
  description: '',
};
function key(id: string) {
  return 'sentinel:monitor:' + session.getState().user?.id + ':' + id;
}
export function readDetails(id?: string) {
  if (id)
    try {
      const value = JSON.parse(localStorage.getItem(key(id)) ?? 'null');
      if (
        typeof value?.environment === 'string' &&
        typeof value.type === 'string' &&
        typeof value.description === 'string' &&
        Array.isArray(value.tags) &&
        value.tags.every((tag: unknown) => typeof tag === 'string')
      )
        return value as typeof emptyDetails;
    } catch {
      return emptyDetails;
    }
  return emptyDetails;
}
export function storeDetails(id: string, value?: typeof emptyDetails) {
  try {
    if (value) localStorage.setItem(key(id), JSON.stringify(value));
    else localStorage.removeItem(key(id));
    return true;
  } catch {
    return false;
  }
}
