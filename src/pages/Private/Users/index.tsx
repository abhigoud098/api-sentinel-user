import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import { AccountFields } from '../Profile';
import { Skeleton } from '@/components/Monitoring';
export default function Users() {
  const [page, go] = useState(0),
    [search, set] = useState(''),
    [id, select] = useState(0);
  const users = useQuery({
    queryKey: queryKeys.users(page, search),
    queryFn: ({ signal }) => api.users(page * 10, 10, search, signal),
    staleTime: 0,
  });
  const user = useQuery({
    queryKey: queryKeys.user(id),
    queryFn: ({ signal }) => api.user(id, signal),
    enabled: !!id,
    staleTime: 0,
  });
  function saved() {
    void users.refetch();
    void user.refetch();
  }
  const status = useMutation({
    mutationFn: async () => {
      if (user.data)
        await api.setUserStatus(
          id,
          user.data.status === 'Active' ? 'Blocked' : 'Active'
        );
    },
    onSuccess: saved,
  });
  return (
    <>
      <h1>Users</h1>
      <input
        type="search"
        aria-label="Search users"
        placeholder="Search by name, username, email or mobile"
        value={search}
        onChange={(e) => {
          set(e.target.value);
          go(0);
          select(0);
        }}
      />
      {users.isLoading && <Skeleton />}
      {users.error && (
        <p role="alert">
          {users.error.message}{' '}
          <button onClick={() => users.refetch()}>Retry</button>
        </p>
      )}
      {users.data && (
        <>
          <section className="panel scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.data.data.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {u.firstname} {u.lastname}
                    </td>
                    <td>{u.email}</td>
                    <td>{u.status}</td>
                    <td>
                      <button className="btn tiny" onClick={() => select(u.id)}>
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <div className="between">
            {users.data.count} users
            <div className="actions">
              <button
                className="btn"
                disabled={!page}
                onClick={() => go(page - 1)}
              >
                Previous
              </button>
              <button
                className="btn"
                disabled={(page + 1) * 10 >= users.data.count}
                onClick={() => go(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
      {user.error && <p role="alert">{user.error.message}</p>}
      {id > 0 && user.data && (
        <>
          <div className="between">
            <h2>{user.data.email}</h2>
            <div className="actions">
              <button
                className="btn danger"
                disabled={status.isPending || user.isFetching}
                onClick={() => {
                  if (
                    window.confirm(
                      'Change account status for ' + user.data.email + '?'
                    )
                  )
                    status.mutate();
                }}
              >
                {user.data.status === 'Active' ? 'Block' : 'Activate'}
              </button>
              <button className="btn" onClick={() => select(0)}>
                Close
              </button>
            </div>
          </div>
          {status.error && <p role="alert">{status.error.message}</p>}
          <AccountFields key={id} profile={user.data} managed saved={saved} />
        </>
      )}
    </>
  );
}
