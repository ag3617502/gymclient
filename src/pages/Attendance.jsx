import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarCheck, LogIn, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDebounced, useFetch } from '../hooks/useFetch';
import { api, errorMessage } from '../lib/api';
import { time, todayISO } from '../lib/format';
import { Avatar, BandBadge, Button, Card, CardHeader, Empty, ErrorBox, Input, PageHeader, Spinner } from '../components/ui';

export default function Attendance() {
  const { can } = useAuth();
  const [day, setDay] = useState(todayISO());
  const [search, setSearch] = useState('');
  const q = useDebounced(search, 250);
  const [busyId, setBusyId] = useState(null);

  const { data: found, loading: searching } = useFetch(q.length >= 2 ? '/members' : null, { search: q, limit: 8 });
  const { data, loading, error, reload } = useFetch('/attendance', { date: day });

  const checkIn = async (m) => {
    setBusyId(m._id);
    try {
      await api.post('/attendance', { memberId: m._id });
      toast.success(`${m.name} checked in`);
      setSearch('');
      if (day !== todayISO()) setDay(todayISO());
      else reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Remove this check-in?')) return;
    try {
      await api.delete(`/attendance/${id}`);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Check-ins" subtitle="Front desk: find a member and check them in." />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2 self-start">
          <CardHeader title="Quick check-in" icon={LogIn} />
          <div className="p-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, phone or member code"
                className="h-12 w-full rounded-xl border border-line bg-ink/60 pl-10 pr-3 text-base focus:border-volt/60 focus:outline-none"
                aria-label="Find member"
              />
            </div>
            <ul className="mt-3 space-y-2">
              {q.length >= 2 && searching && <li className="text-sm text-muted">Searching…</li>}
              {q.length >= 2 && !searching && found?.items.length === 0 && <li className="text-sm text-muted">No member found.</li>}
              {q.length >= 2 &&
                found?.items.map((m) => (
                  <li key={m._id} className="flex items-center gap-3 rounded-xl border border-line bg-ink/40 p-3">
                    <Avatar name={m.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{m.name}</p>
                      <div className="mt-1">
                        <BandBadge band={m.band} daysLeft={m.daysLeft} />
                      </div>
                    </div>
                    <Button size="sm" loading={busyId === m._id} disabled={m.membershipStatus !== 'active'} onClick={() => checkIn(m)}>
                      Check in
                    </Button>
                  </li>
                ))}
            </ul>
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title={`${data?.count ?? 0} check-ins`}
            subtitle={day === todayISO() ? 'Today' : day}
            icon={CalendarCheck}
            action={<Input type="date" max={todayISO()} value={day} onChange={(e) => setDay(e.target.value)} aria-label="Day" />}
          />
          {error && (
            <div className="p-5">
              <ErrorBox message={error} onRetry={reload} />
            </div>
          )}
          {loading && !data ? (
            <Spinner />
          ) : !data?.items.length ? (
            <Empty icon={CalendarCheck} title="No check-ins for this day" />
          ) : (
            <ul className="divide-y divide-line px-2 py-2">
              {data.items.map((a) => (
                <li key={a._id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="w-20 shrink-0 whitespace-nowrap text-sm font-semibold tabular text-volt">{time(a.checkInAt)}</span>
                  <Link to={`/members/${a.member?._id}`} className="min-w-0 flex-1 hover:text-volt">
                    <p className="truncate text-sm font-semibold">{a.member?.name}</p>
                    <p className="text-xs text-muted">{a.member?.memberCode}</p>
                  </Link>
                  {can('owner', 'manager') && (
                    <button onClick={() => remove(a._id)} className="rounded-lg p-2 text-muted hover:text-critical" aria-label="Remove check-in">
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
