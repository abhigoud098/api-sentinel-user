import { ApiError } from '@/utils/api-error.utils';
import { useUser } from '@/hooks/useUsers';

export const UserList = () => {
  const {
    fetchUsers: { data, isLoading, isError, error },
  } = useUser();

  if (isLoading) return <p>Loading...</p>;
  if (error instanceof ApiError && error.type === 'cancelled') return null;
  if (isError) return <p>Error fetching users</p>;

  return (
    <ul>
      {data?.map((user) => (
        <li key={user.id}>
          {user.name} - {user.email}
        </li>
      ))}
    </ul>
  );
};
