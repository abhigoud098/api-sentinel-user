import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '@/api/sentinel';
import { queryKeys } from '@/lib/queryKeys';
import type { User, Admin, UserEdit } from '@/api/contracts';
import { useAuth } from '@/hooks/useAuth';
import { Skeleton } from '@/components/Monitoring';

export function AccountFields({
  profile,
  managed = false,
  saved,
}: {
  profile: Admin | User;
  managed?: boolean;
  saved: () => void;
}) {
  const admin = useAuth().userType === 'admin' && !managed;
  const fields: [keyof UserEdit, string][] = [
    ['firstname', 'First name'],
    ['lastname', 'Last name'],
    ['email', 'Email'],
  ];
  if (!admin)
    fields.push(
      ['username', 'Username'],
      ['country', 'Country'],
      ['dialCode', 'Dial code'],
      ['mobile', 'Mobile']
    );
  const edit = useMutation({
    mutationFn: async (form: FormData) => {
      const changes: UserEdit & { password?: string } = {};
      for (const [key] of fields) {
        const value = String(form.get(key)).trim();
        if (value !== ((profile as User)[key] ?? '')) changes[key] = value;
      }
      if (changes.mobile && !managed) {
        changes.country = String(form.get('country')).trim();
        changes.dialCode = String(form.get('dialCode')).trim();
        if (!changes.country || !changes.dialCode)
          throw Error('Enter a country and dial code for this number.');
      }
      if (managed && form.get('password'))
        changes.password = String(form.get('password'));
      if (!Object.keys(changes).length) throw Error('No changes to save.');
      if (managed) await api.editUser(profile.id, changes);
      else if (admin) await api.editAdmin(changes);
      else await api.editMe(changes);
    },
    onSuccess: saved,
  });
  return (
    <form
      className="panel pad stack"
      onSubmit={(e) => {
        e.preventDefault();
        edit.mutate(new FormData(e.currentTarget));
      }}
    >
      <h2>Account details</h2>
      <div className="pair">
        {fields.map(([key, title], i) => (
          <label key={key}>
            {title}
            <input
              name={key}
              type={key === 'email' ? 'email' : 'text'}
              required={i < 3}
              defaultValue={(profile as User)[key] ?? ''}
            />
          </label>
        ))}
        {managed && (
          <label>
            New password (optional)
            <input
              name="password"
              type="password"
              minLength={8}
              autoComplete="new-password"
            />
          </label>
        )}
      </div>
      <button className="btn primary" disabled={edit.isPending}>
        Save changes
      </button>
      {edit.error && <p role="alert">{edit.error.message}</p>}
      {edit.isSuccess && <p role="status">Changes saved.</p>}
    </form>
  );
}
export default function Profile() {
  const { userType, refreshUser } = useAuth();
  const admin = userType === 'admin';
  const profile = useQuery<Admin | User>({
    queryKey: queryKeys.profile(userType),
    queryFn: ({ signal }) => (admin ? api.admin(signal) : api.me(signal)),
  });
  function saved() {
    void profile.refetch();
    void refreshUser();
  }
  const [image, setImage] = useState<string | null>(null);
  const action = useMutation({
    mutationFn: async (form: FormData) => {
      const file = form.get('file');
      if (file instanceof File) {
        if (!/\.(jpg|jpeg|png)$/.test(file.name) || file.size > 15000000)
          throw Error('Choose a .jpg, .jpeg or .png file up to 15 MB.');
        const upload = await api.upload(file);
        const result = await (admin ? api.adminImage : api.setImage)(
          upload.meta.filename
        );
        setImage(result.profileImage);
        saved();
        return 'Profile photo updated.';
      }
      const oldPassword = String(form.get('oldPassword'));
      if (!form.has('newPassword')) {
        await api.confirmAdmin(oldPassword);
        return 'Admin password confirmed.';
      }
      await (admin ? api.adminPassword : api.changePassword)({
        oldPassword,
        newPassword: String(form.get('newPassword')),
      });
      return 'Password changed.';
    },
  });
  if (profile.error)
    return (
      <p role="alert">
        {profile.error.message}{' '}
        <button onClick={() => profile.refetch()}>Retry</button>
      </p>
    );
  if (!profile.data) return <Skeleton />;
  return (
    <>
      <h1>{admin ? 'Admin profile' : 'Profile'}</h1>
      <div className="columns align">
        <div className="stack">
          <AccountFields profile={profile.data} saved={saved} />
          {[
            'Change password',
            ...(admin ? ['Confirm admin password'] : []),
          ].map((title, i) => (
            <form
              className="panel pad stack"
              key={title}
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                action.mutate(new FormData(form), {
                  onSuccess: () => form.reset(),
                });
              }}
            >
              <h2>{title}</h2>
              <label>
                Current password
                <input
                  type="password"
                  name="oldPassword"
                  required
                  autoComplete="current-password"
                />
              </label>
              {!i && (
                <label>
                  New password
                  <input
                    type="password"
                    name="newPassword"
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                  <small>Use uppercase, lowercase, a digit and a symbol.</small>
                </label>
              )}
              <button className="btn" disabled={action.isPending}>
                {title}
              </button>
            </form>
          ))}
        </div>
        <form
          className="panel pad stack"
          onSubmit={(e) => {
            e.preventDefault();
            action.mutate(new FormData(e.currentTarget));
          }}
        >
          <h2>Profile photo</h2>
          {(image || profile.data.profileImage) && (
            <img
              width={120}
              alt="Profile"
              src={image || profile.data.profileImage || ''}
            />
          )}
          <input
            aria-label="Profile photo"
            type="file"
            name="file"
            accept=".jpg,.jpeg,.png"
            required
          />
          <button disabled={action.isPending} className="btn">
            Upload photo
          </button>
        </form>
      </div>
      {action.error && (
        <div role="alert" className="alert">
          {action.error.message}
        </div>
      )}
      {action.data && (
        <div role="status" className="alert success">
          {action.data}
        </div>
      )}
    </>
  );
}
