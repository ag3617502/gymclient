import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { api, errorMessage } from '../lib/api';
import { dateTime } from '../lib/format';
import { Avatar, Badge, Button, Card, CardHeader, Input, Modal, PageHeader, Select } from '../components/ui';

function GymProfile() {
  const { tenant, refreshTenant } = useAuth();
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => setF({ name: tenant.name, phone: tenant.phone || '', city: tenant.city || '', address: tenant.address || '', timezone: tenant.timezone, currency: tenant.currency }), [tenant]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
      const r = await api.patch('/settings/gym', body);
      refreshTenant(r.data.tenant);
      toast.success('Gym profile saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Gym profile" subtitle={`Workspace: ${tenant.slug} · plan ${tenant.saasPlan}`} icon={Building2} />
      <form onSubmit={save} className="grid gap-4 p-5 sm:grid-cols-2">
        <Input label="Gym name" required value={f.name || ''} onChange={set('name')} />
        <Input label="Phone" value={f.phone || ''} onChange={set('phone')} />
        <Input label="City" value={f.city || ''} onChange={set('city')} />
        <Input label="Address" value={f.address || ''} onChange={set('address')} />
        <Input label="Timezone" value={f.timezone || ''} onChange={set('timezone')} hint="IANA name, e.g. Asia/Kolkata. Used for expiry dates and peak-hour reports." />
        <Input label="Currency" maxLength={3} value={f.currency || ''} onChange={set('currency')} />
        <div className="sm:col-span-2">
          <Button type="submit" loading={busy}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  );
}

function ChangePassword() {
  const [f, setF] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/auth/change-password', f);
      toast.success('Password changed. Other sessions were signed out.');
      setF({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <CardHeader title="Change password" icon={KeyRound} />
      <form onSubmit={save} className="space-y-4 p-5">
        <Input label="Current password" type="password" autoComplete="current-password" required value={f.currentPassword} onChange={(e) => setF((x) => ({ ...x, currentPassword: e.target.value }))} />
        <Input label="New password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters, with a letter and a number" value={f.newPassword} onChange={(e) => setF((x) => ({ ...x, newPassword: e.target.value }))} />
        <Button type="submit" loading={busy}>
          Update password
        </Button>
      </form>
    </Card>
  );
}

const ROLE_OPTIONS = [
  { value: 'manager', label: 'Manager — everything except settings' },
  { value: 'staff', label: 'Front desk — members, fees, check-ins' },
];

function Staff() {
  const { user } = useAuth();
  const { data, reload } = useFetch('/settings/staff');
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/settings/staff', f);
      toast.success('Staff account created');
      setOpen(false);
      setF({ name: '', email: '', password: '', role: 'staff' });
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const update = async (u, body) => {
    try {
      await api.patch(`/settings/staff/${u._id}`, body);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Team & roles"
        subtitle="Each person gets their own login. Front desk staff can't see revenue reports."
        icon={ShieldCheck}
        action={
          <Button size="sm" icon={UserPlus} onClick={() => setOpen(true)}>
            Add staff
          </Button>
        }
      />
      <ul className="divide-y divide-line p-2">
        {data?.items.map((u) => (
          <li key={u._id} className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar name={u.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {u.name} {u._id === user._id && <span className="text-xs text-muted">(you)</span>}
                </p>
                <p className="truncate text-xs text-muted">
                  {u.email} · last login {dateTime(u.lastLoginAt)}
                </p>
              </div>
            </div>
            {u.role === 'owner' ? (
              <Badge tone="volt">Owner</Badge>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  value={u.role}
                  onChange={(e) => update(u, { role: e.target.value })}
                  className="h-8 rounded-lg border border-line bg-ink/60 px-2 text-xs"
                  aria-label={`Role for ${u.name}`}
                >
                  <option value="manager">Manager</option>
                  <option value="staff">Front desk</option>
                </select>
                <Button size="sm" variant={u.isActive ? 'secondary' : 'primary'} onClick={() => update(u, { isActive: !u.isActive })}>
                  {u.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add staff"
        footer={
          <Button type="submit" form="staff-form" loading={busy}>
            Create account
          </Button>
        }
      >
        <form id="staff-form" onSubmit={create} className="space-y-4">
          <Input label="Name" required value={f.name} onChange={set('name')} />
          <Input label="Email" type="email" required value={f.email} onChange={set('email')} />
          <Input label="Temporary password" type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} hint="Share it privately; they can change it after logging in." />
          <Select label="Role" value={f.role} onChange={set('role')} options={ROLE_OPTIONS} />
        </form>
      </Modal>
    </Card>
  );
}

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Your gym profile, team and security." />
      <div className="grid gap-6 lg:grid-cols-2">
        <GymProfile />
        <ChangePassword />
        <Staff />
      </div>
    </>
  );
}
