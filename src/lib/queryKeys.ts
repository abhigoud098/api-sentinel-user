export const queryKeys = {
  monitors: ['monitors'] as const,
  monitor: (id: string | number) => ['monitor', String(id)] as const,
  checks: (id: string | number, page?: number) =>
    page === undefined
      ? (['checks', String(id)] as const)
      : (['checks', String(id), page] as const),
  check: (id: string | number, checkId?: string | number) =>
    checkId === undefined
      ? (['check', String(id)] as const)
      : (['check', String(id), checkId] as const),
  users: (page?: number, search?: string) =>
    page === undefined
      ? (['users'] as const)
      : (['users', page, search ?? ''] as const),
  user: (id: string | number) => ['user', String(id)] as const,
  profile: (userType: string | null) => ['profile', userType] as const,
  health: ['health'] as const,
  ready: ['ready'] as const,
  alertSettings: ['alertSettings'] as const,
};
