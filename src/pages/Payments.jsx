import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, Receipt, Search } from 'lucide-react';
import { useDebounced, useFetch } from '../hooks/useFetch';
import { cleanParams, errorMessage } from '../lib/api';
import { downloadCsv, fetchAll } from '../lib/csv';
import { PAYMENT_MODES, date, dateTime, money, num, titleCase } from '../lib/format';
import { Badge, Button, Card, Empty, ErrorBox, FeeBadge, Input, PageHeader, Pagination, Segmented, Select, Spinner, StatCard, Table, Td, Th } from '../components/ui';

const TABS = [
  { value: 'spend', label: 'Member-wise spend' },
  { value: 'payments', label: 'Transactions' },
  { value: 'subscriptions', label: 'Plans sold' },
];

const ENDPOINT = { spend: '/subscriptions/member-spend', payments: '/subscriptions/payments', subscriptions: '/subscriptions' };

const MemberCell = ({ m }) => (
  <Link to={`/members/${m?._id}`} className="hover:text-volt">
    <p className="font-semibold">{m?.name || '—'}</p>
    <p className="text-xs text-muted">
      {m?.memberCode} · {m?.phone}
    </p>
  </Link>
);

const COLUMNS = {
  spend: [
    { label: 'Member', value: (r) => r.member?.name },
    { label: 'Code', value: (r) => r.member?.memberCode },
    { label: 'Phone', value: (r) => r.member?.phone },
    { label: 'Plans', value: (r) => (r.plans || []).map((p) => `${p.planName} x${p.times}`).join('; ') },
    { label: 'Purchases', value: (r) => r.purchases },
    { label: 'Months bought', value: (r) => r.totalMonths },
    { label: 'Total billed', value: (r) => r.totalBilled },
    { label: 'Total paid', value: (r) => r.totalPaid },
    { label: 'Due', value: (r) => r.totalDue },
  ],
  payments: [
    { label: 'Date', value: (r) => new Date(r.paidAt).toISOString() },
    { label: 'Member', value: (r) => r.member?.name },
    { label: 'Code', value: (r) => r.member?.memberCode },
    { label: 'Plan', value: (r) => r.planName },
    { label: 'Mode', value: (r) => r.mode },
    { label: 'Reference', value: (r) => r.reference },
    { label: 'Amount', value: (r) => r.amount },
  ],
  subscriptions: [
    { label: 'Member', value: (r) => r.member?.name },
    { label: 'Code', value: (r) => r.member?.memberCode },
    { label: 'Plan', value: (r) => r.planName },
    { label: 'Start', value: (r) => r.startDate?.slice(0, 10) },
    { label: 'End', value: (r) => r.endDate?.slice(0, 10) },
    { label: 'Price', value: (r) => r.price },
    { label: 'Discount', value: (r) => r.discount },
    { label: 'Final', value: (r) => r.finalAmount },
    { label: 'Paid', value: (r) => r.amountPaid },
    { label: 'Fee status', value: (r) => r.feeStatus },
  ],
};

export default function Payments() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab');
  const tab = ENDPOINT[rawTab] ? rawTab : 'spend';
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const [exporting, setExporting] = useState(false);

  const f = {
    month: params.get('month') || '',
    from: params.get('from') || '',
    to: params.get('to') || '',
    planId: params.get('planId') || '',
    min: params.get('min') || '',
    max: params.get('max') || '',
    mode: params.get('mode') || '',
    feeStatus: params.get('feeStatus') || '',
    sort: params.get('sort') || '',
    page: Number(params.get('page') || 1),
  };
  const set = (patch) => setParams(cleanParams({ tab, ...f, page: 1, ...patch }), { replace: true });

  // A new search starts from the first page.
  useEffect(() => {
    if (f.page !== 1) set({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const apiParams = cleanParams({
    month: f.month,
    from: f.month ? '' : f.from,
    to: f.month ? '' : f.to,
    planId: f.planId,
    search: q,
    sort: f.sort,
    ...(tab === 'spend' ? { minPaid: f.min, maxPaid: f.max } : { minAmount: f.min, maxAmount: f.max }),
    ...(tab === 'payments' && { mode: f.mode }),
    ...(tab === 'subscriptions' && { feeStatus: f.feeStatus }),
  });

  const { data: plans } = useFetch('/plans');
  const { data, loading, error, reload } = useFetch(ENDPOINT[tab], { ...apiParams, page: f.page, limit: 20 });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows = await fetchAll(ENDPOINT[tab], apiParams);
      downloadCsv(`${tab}-${f.month || 'all'}.csv`, COLUMNS[tab], rows);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const sortOptions = {
    spend: [
      { value: 'paid', label: 'Highest paid' },
      { value: 'purchases', label: 'Most purchases' },
      { value: 'due', label: 'Highest due' },
    ],
    subscriptions: [
      { value: 'newest', label: 'Newest' },
      { value: 'amount', label: 'Highest amount' },
      { value: 'due', label: 'Highest due' },
    ],
  }[tab];

  const s = data?.summary;

  return (
    <>
      <PageHeader title="Payments" subtitle="Who paid how much, for which plan, and when.">
        <Button variant="secondary" icon={Download} loading={exporting} onClick={exportCsv}>
          Export CSV
        </Button>
      </PageHeader>

      <Segmented className="mb-4" value={tab} onChange={(v) => setParams({ tab: v })} options={TABS} />

      {/* Filters */}
      <Card className="mb-4 p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <div className="relative col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-muted">Member</span>
            <Search className="pointer-events-none absolute bottom-3 left-3 size-4 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, phone, code" className="h-10 w-full rounded-lg border border-line bg-ink/60 pl-9 pr-3 text-sm focus:border-volt/60 focus:outline-none" />
          </div>
          <Input label="Month" type="month" value={f.month} onChange={(e) => set({ month: e.target.value })} />
          <Input label="From" type="date" value={f.from} disabled={Boolean(f.month)} onChange={(e) => set({ from: e.target.value })} />
          <Input label="To" type="date" value={f.to} disabled={Boolean(f.month)} onChange={(e) => set({ to: e.target.value })} />
          <Select label="Plan" value={f.planId} onChange={(e) => set({ planId: e.target.value })} placeholder="All plans" options={(plans?.items || []).map((p) => ({ value: p._id, label: p.name }))} />
          <Input label={tab === 'spend' ? 'Min total paid' : 'Min amount'} type="number" min="0" value={f.min} onChange={(e) => set({ min: e.target.value })} />
          <Input label={tab === 'spend' ? 'Max total paid' : 'Max amount'} type="number" min="0" value={f.max} onChange={(e) => set({ max: e.target.value })} />
          {tab === 'payments' && <Select label="Mode" value={f.mode} onChange={(e) => set({ mode: e.target.value })} placeholder="All modes" options={PAYMENT_MODES} />}
          {tab === 'subscriptions' && (
            <Select
              label="Fee status"
              value={f.feeStatus}
              onChange={(e) => set({ feeStatus: e.target.value })}
              placeholder="Any"
              options={['paid', 'partial', 'unpaid'].map((v) => ({ value: v, label: titleCase(v) }))}
            />
          )}
          {sortOptions && <Select label="Sort" value={f.sort || sortOptions[0].value} onChange={(e) => set({ sort: e.target.value })} options={sortOptions} />}
        </div>
        {(f.month || f.from || f.to || f.planId || f.min || f.max || f.mode || f.feeStatus) && (
          <button onClick={() => setParams({ tab })} className="mt-3 text-xs font-semibold text-volt hover:underline">
            Clear filters
          </button>
        )}
      </Card>

      {/* Summary */}
      {s && (
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {tab === 'spend' && (
            <>
              <StatCard label="Members" value={num(s.members)} />
              <StatCard label="Total collected" value={money(s.totalPaid)} tone="good" />
              <StatCard label="Total due" value={money(s.totalDue)} />
            </>
          )}
          {tab === 'payments' && (
            <>
              <StatCard label="Transactions" value={num(s.count)} />
              <StatCard label="Total collected" value={money(s.total)} />
              <StatCard label="Average payment" value={money(s.avg)} />
            </>
          )}
          {tab === 'subscriptions' && (
            <>
              <StatCard label="Plans sold" value={num(s.count)} />
              <StatCard label="Billed / collected" value={money(s.paid)} hint={`of ${money(s.billed)} billed`} />
              <StatCard label="Outstanding" value={money(s.due)} />
            </>
          )}
        </div>
      )}

      {error && <ErrorBox message={error} onRetry={reload} />}
      <Card>
        {loading && !data ? (
          <Spinner />
        ) : !data?.items?.length ? (
          <Empty icon={Receipt} title="No records match these filters" />
        ) : (
          <>
            <Table
              head={
                tab === 'spend' ? (
                  <>
                    <Th>Member</Th>
                    <Th>Plans taken</Th>
                    <Th className="text-right">Purchases</Th>
                    <Th className="text-right">Total paid</Th>
                    <Th className="text-right">Due</Th>
                  </>
                ) : tab === 'payments' ? (
                  <>
                    <Th>Date</Th>
                    <Th>Member</Th>
                    <Th>Plan</Th>
                    <Th>Mode</Th>
                    <Th className="text-right">Amount</Th>
                  </>
                ) : (
                  <>
                    <Th>Member</Th>
                    <Th>Plan</Th>
                    <Th>Period</Th>
                    <Th>Fee</Th>
                    <Th className="text-right">Paid / total</Th>
                  </>
                )
              }
            >
              {data.items.map((r) => (
                <tr key={r._id} className="hover:bg-surface-2/50">
                  {tab === 'spend' && (
                    <>
                      <Td>
                        <MemberCell m={r.member} />
                      </Td>
                      <Td className="whitespace-normal">
                        <div className="flex flex-wrap gap-1.5">
                          {(r.plans || []).map((p) => (
                            <Badge key={p.planName} tone="volt">
                              {p.planName} ×{p.times}
                            </Badge>
                          ))}
                        </div>
                        <p className="mt-1 text-xs text-muted">{r.totalMonths} months bought</p>
                      </Td>
                      <Td className="text-right tabular">{r.purchases}</Td>
                      <Td className="text-right font-semibold tabular">{money(r.totalPaid)}</Td>
                      <Td className={`text-right tabular ${r.totalDue > 0 ? 'text-critical' : 'text-muted'}`}>{money(r.totalDue)}</Td>
                    </>
                  )}
                  {tab === 'payments' && (
                    <>
                      <Td className="tabular text-muted">{dateTime(r.paidAt)}</Td>
                      <Td>
                        <MemberCell m={r.member} />
                      </Td>
                      <Td>{r.planName}</Td>
                      <Td>
                        <Badge>{titleCase(r.mode)}</Badge>
                      </Td>
                      <Td className="text-right font-semibold tabular text-good">{money(r.amount)}</Td>
                    </>
                  )}
                  {tab === 'subscriptions' && (
                    <>
                      <Td>
                        <MemberCell m={r.member} />
                      </Td>
                      <Td>
                        {r.planName}
                        {r.discount > 0 && <span className="ml-2 text-xs text-muted">-{money(r.discount)}</span>}
                      </Td>
                      <Td className="tabular text-muted">
                        {date(r.startDate)} → {date(r.endDate)}
                      </Td>
                      <Td>
                        <FeeBadge status={r.feeStatus} />
                      </Td>
                      <Td className="text-right tabular">
                        <span className="font-semibold">{money(r.amountPaid)}</span> <span className="text-muted">/ {money(r.finalAmount)}</span>
                      </Td>
                    </>
                  )}
                </tr>
              ))}
            </Table>
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={(page) => set({ page })} />
          </>
        )}
      </Card>
    </>
  );
}
