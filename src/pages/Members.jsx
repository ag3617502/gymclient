import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, UserPlus, Users } from 'lucide-react';
import { useDebounced, useFetch } from '../hooks/useFetch';
import { cleanParams } from '../lib/api';
import { date, money } from '../lib/format';
import { Avatar, BandBadge, Button, Card, Empty, ErrorBox, FeeBadge, PageHeader, Pagination, Segmented, Select, Spinner, Table, Td, Th } from '../components/ui';
import { MemberFormModal } from '../components/modals';

const STATUS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'expiring', label: 'Expiring soon' },
  { value: 'expired', label: 'Expired' },
  { value: 'none', label: 'No plan' },
];

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'endDate', label: 'Expiry date' },
  { value: 'totalPaid', label: 'Highest paying' },
];

export default function Members() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [adding, setAdding] = useState(false);
  const q = useDebounced(search);

  const filters = {
    status: params.get('status') || 'all',
    expiringInDays: params.get('expiringInDays') || '5',
    feeStatus: params.get('feeStatus') || '',
    planId: params.get('planId') || '',
    sort: params.get('sort') || 'newest',
    page: Number(params.get('page') || 1),
  };

  const update = (patch) => {
    const next = { ...filters, search: q, ...patch };
    if (!('page' in patch)) next.page = 1;
    setParams(cleanParams({ ...next, page: next.page === 1 ? '' : next.page, sort: next.sort === 'newest' ? '' : next.sort }), { replace: true });
  };

  // Keep the debounced search in the URL.
  useEffect(() => {
    if ((params.get('search') || '') !== q) update({ search: q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const { data: plans } = useFetch('/plans');
  const { data, loading, error, reload } = useFetch('/members', cleanParams({ ...filters, search: q, limit: 20 }));

  return (
    <>
      <PageHeader title="Members" subtitle="Everyone who trains at your gym.">
        <Button icon={UserPlus} onClick={() => setAdding(true)}>
          Add member
        </Button>
      </PageHeader>

      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email or member code…"
              className="h-11 w-full rounded-xl border border-line bg-ink/60 pl-10 pr-3 text-sm focus:border-volt/60 focus:outline-none"
              aria-label="Search members"
            />
          </div>
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
            <Segmented value={filters.status} onChange={(status) => update({ status })} options={STATUS} />
            {filters.status === 'expiring' && (
              <Select
                className="w-full xl:w-40"
                value={filters.expiringInDays}
                onChange={(e) => update({ expiringInDays: e.target.value })}
                options={[1, 2, 3, 5, 7, 10, 15, 30].map((d) => ({ value: String(d), label: `Within ${d} day${d > 1 ? 's' : ''}` }))}
                aria-label="Expiring within"
              />
            )}
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              <Select
                value={filters.feeStatus}
                onChange={(e) => update({ feeStatus: e.target.value })}
                placeholder="Any fee status"
                options={[
                  { value: 'paid', label: 'Fees paid' },
                  { value: 'partial', label: 'Partially paid' },
                  { value: 'unpaid', label: 'Unpaid' },
                ]}
                aria-label="Fee status"
              />
              <Select value={filters.planId} onChange={(e) => update({ planId: e.target.value })} placeholder="Any plan" options={(plans?.items || []).map((p) => ({ value: p._id, label: p.name }))} aria-label="Plan" />
              <Select value={filters.sort} onChange={(e) => update({ sort: e.target.value })} options={SORTS} aria-label="Sort" />
            </div>
          </div>
        </div>
      </Card>

      {error && <ErrorBox message={error} onRetry={reload} />}

      <Card>
        {loading && !data ? (
          <Spinner />
        ) : !data?.items.length ? (
          <Empty icon={Users} title="No members found" text="Try a different filter, or add your first member." action={<Button icon={UserPlus} onClick={() => setAdding(true)}>Add member</Button>} />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block">
              <Table
                head={
                  <>
                    <Th>Member</Th>
                    <Th>Current plan</Th>
                    <Th>Ends</Th>
                    <Th>Status</Th>
                    <Th>Fee</Th>
                    <Th className="text-right">Lifetime paid</Th>
                  </>
                }
              >
                {data.items.map((m) => (
                  <tr key={m._id} onClick={() => navigate(`/members/${m._id}`)} className="cursor-pointer hover:bg-surface-2/60">
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={m.name} />
                        <div>
                          <p className="font-semibold">{m.name}</p>
                          <p className="text-xs text-muted">
                            {m.memberCode} · {m.phone}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>{m.current?.planName || <span className="text-muted">—</span>}</Td>
                    <Td className="tabular">{date(m.current?.endDate)}</Td>
                    <Td>
                      <BandBadge band={m.band} daysLeft={m.daysLeft} />
                    </Td>
                    <Td>
                      <FeeBadge status={m.current?.feeStatus} />
                      {m.current?.dueAmount > 0 && <p className="mt-1 text-xs text-critical">Due {money(m.current.dueAmount)}</p>}
                    </Td>
                    <Td className="text-right">
                      <p className="font-semibold tabular">{money(m.totals.totalPaid)}</p>
                      <p className="text-xs text-muted">{m.totals.purchases} purchase{m.totals.purchases === 1 ? '' : 's'}</p>
                    </Td>
                  </tr>
                ))}
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((m) => (
                <li key={m._id}>
                  <Link to={`/members/${m._id}`} className="flex gap-3 p-4 active:bg-surface-2">
                    <Avatar name={m.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-semibold">{m.name}</p>
                        <FeeBadge status={m.current?.feeStatus} />
                      </div>
                      <p className="text-xs text-muted">
                        {m.current?.planName || 'No plan'} · {m.phone}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <BandBadge band={m.band} daysLeft={m.daysLeft} />
                        <span className="text-xs font-semibold tabular">{money(m.totals.totalPaid)}</span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={(page) => update({ page })} />
          </>
        )}
      </Card>

      <MemberFormModal open={adding} onClose={() => setAdding(false)} onSaved={(m) => navigate(`/members/${m._id}`)} />
    </>
  );
}
