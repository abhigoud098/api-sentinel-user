import { useQuery } from '@tanstack/react-query';
import { fetchUsersApi } from '@/api/users.api';
import { queryKeys } from '@/lib/queryKeys';

export function useUser() {
  const fetchUsers = useQuery({
    queryKey: queryKeys.users(),
    queryFn: ({ signal }) => fetchUsersApi(signal),
  });

  return {
    fetchUsers,
  };
}
