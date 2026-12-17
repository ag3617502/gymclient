import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BellRing, HandCoins, MessageCircle, Phone, RefreshCw } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { cleanParams } from '../lib/api';
import { date, money } from '../lib/format';
import { BANDS, BandBadge, Button, Card, Empty, ErrorBox, FeeBadge, PageHeader, Segmented, Select, Spinner, cx } from '../components/ui';
import { PaymentModal, SubscriptionModal } from '../components/modals';

const BAND_ORDER = ['red', 'orange', 'yellow'];

function reminderText(m) {
  const when = m.daysLeft < 0 ? `expired on ${date(m.current.endDate)}` : m.daysLeft === 0 ? 'ends today' : `ends on ${date(m.current.endDate)}`;
  const due = m.current.dueAmount > 0 ? ` Pending fee: ${money(m.current.dueAmount)}.` : '';
  return `Hi ${m.name.split(' ')[0]}, your ${m.current.planName} membership ${when}.${due} Please renew to keep training without a break. See you at the gym!`;
}

function AlertRow({ m, onRenew, onCollect }) {
  const b = BANDS[m.band];
  const wa = `https://wa.me/${m.phone.replace(/\D/g, '').replace(/^(?!91)(\d{10})$/, '91$1')}?text=${encodeURIComponent(reminderText(m))}`;
  return (
    <li className="relative flex flex-col gap-3 p-4 pl-5 sm:flex-row sm:items-center">
      <span className={cx('absolute inset-y-3 left-0 w-1 rounded-r', b.bar)} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/members/${m._id}`} className="font-semibold hover:text-volt">
            {m.name}
          </Link>
          <span className="text-xs text-muted">{m.memberCode}</span>
        </div>
        <p className="mt-0.5 text-xs text-muted">
          {m.current.planName} · ends {date(m.current.endDate)} · {m.phone}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <BandBadge band={m.band} daysLeft={m.daysLeft} />
        <FeeBadge status={m.current.feeStatus} />
      </div>
      <div className="flex gap-1.5">
        <a href={`tel:${m.phone}`} className="grid size-9 place-items-center rounded-lg border border-line text-muted hover:text-fg" aria-label={`Call ${m.name}`} title="Call">
          <Phone className="size-4" />
        </a>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="grid size-9 place-items-center rounded-lg border border-line text-muted hover:text-good" aria-label={`WhatsApp reminder to ${m.name}`} title="Send WhatsApp reminder">
          <MessageCircle className="size-4" />
        </a>
        {m.current.dueAmount > 0 && (
          <Button size="sm" variant="secondary" icon={HandCoins} onClick={() => onCollect(m)}>
            {money(m.current.dueAmount)}
          </Button>
        )}
        <Button size="sm" icon={RefreshCw} onClick={() => onRenew(m)}>
          Renew
        </Button>
      </div>
    </li>
  );
}

export default function FeeAlerts() {
  const [params, setParams] = useSearchParams();
  const band = params.get('band') || 'all';
  const days = params.get('days') || '5';
  const expiredWithin = params.get('expiredWithin') || '7';
  const set = (patch) => setParams(cleanParams({ band, days, expiredWithin, ...patch }), { replace: true });

  const { data, loading, error, reload } = useFetch('/subscriptions/expiring', { days, expiredWithin });
  const [renew, setRenew] = useState(null);
  const [collect, setCollect] = useState(null);

  const items = (data?.items || []).filter((m) => band === 'all' || m.band === band);
  const counts = data?.counts || {};

  return (
    <>
      <PageHeader title="Fee alerts" subtitle="Memberships that are ending soon or have just ended. Call, remind or renew in one tap." />

      {/* Legend + band filter */}
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {BAND_ORDER.map((k) => {
          const b = BANDS[k];
          const Icon = b.icon;
          return (
            <button
              key={k}
              onClick={() => set({ band: band === k ? 'all' : k })}
              aria-pressed={band === k}
              className={cx('flex items-center gap-3 rounded-2xl border p-4 text-left transition', b.cls, band === k ? 'ring-2 ring-current' : 'hover:brightness-125')}
            >
              <Icon className="size-6 shrink-0" />
              <div>
                <p className="font-display text-4xl leading-none text-fg">{counts[k] ?? 0}</p>
                <p className="text-xs font-semibold">
                  {k === 'red' ? `Expired (last ${expiredWithin}d) or ends today` : b.label}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <Card className="mb-4 flex flex-col gap-3 p-4 md:flex-row md:items-end">
        <Segmented
          value={band}
          onChange={(v) => set({ band: v })}
          options={[
            { value: 'all', label: 'All', count: (counts.red || 0) + (counts.orange || 0) + (counts.yellow || 0) + (counts.green || 0) },
            { value: 'red', label: 'Red', count: counts.red || 0 },
            { value: 'orange', label: 'Orange', count: counts.orange || 0 },
            { value: 'yellow', label: 'Yellow', count: counts.yellow || 0 },
            ...(Number(days) > 5 ? [{ value: 'green', label: 'Later', count: counts.green || 0 }] : []),
          ]}
        />
        <div className="grid flex-1 grid-cols-2 gap-3 md:ml-auto md:max-w-md">
          <Select
            label="Ending within"
            value={days}
            onChange={(e) => set({ days: e.target.value })}
            options={[2, 5, 7, 10, 15, 30].map((d) => ({ value: String(d), label: `${d} days` }))}
          />
          <Select
            label="Include expired in last"
            value={expiredWithin}
            onChange={(e) => set({ expiredWithin: e.target.value })}
            options={[0, 3, 7, 15, 30, 60].map((d) => ({ value: String(d), label: d === 0 ? 'Only today' : `${d} days` }))}
          />
        </div>
      </Card>

      {error && <ErrorBox message={error} onRetry={reload} />}
      <Card>
        {loading && !data ? (
          <Spinner />
        ) : items.length === 0 ? (
          <Empty icon={BellRing} title="All clear" text="No memberships in this range need attention." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((m) => (
              <AlertRow key={m._id} m={m} onRenew={setRenew} onCollect={setCollect} />
            ))}
          </ul>
        )}
      </Card>

      <SubscriptionModal open={Boolean(renew)} onClose={() => setRenew(null)} member={renew} onSaved={reload} />
      <PaymentModal
        open={Boolean(collect)}
        onClose={() => setCollect(null)}
        subscription={collect && { ...collect.current }}
        memberName={collect?.name}
        onSaved={reload}
      />
    </>
  );
}
