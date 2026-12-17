import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Archive, CalendarCheck, HandCoins, Mail, Pencil, Phone, RefreshCw, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { api, errorMessage } from '../lib/api';
import { date, dateTime, money, titleCase } from '../lib/format';
import { Avatar, BANDS, BandBadge, Badge, Button, Card, CardHeader, Empty, ErrorBox, FeeBadge, Spinner, cx } from '../components/ui';
import { MemberFormModal, PaymentModal, SubscriptionModal } from '../components/modals';

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-xl border border-line bg-ink/40 p-4">
      <p className="text-[11px] uppercase tracking-wider text-muted">{label}</p>
      <p className={cx('mt-1 font-display text-3xl leading-none', tone)}>{value}</p>
    </div>
  );
}

export default function MemberDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const { data, loading, error, reload } = useFetch(`/members/${id}`);
  const [editing, setEditing] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [paying, setPaying] = useState(null);

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { member, subscriptions, planBreakdown, attendance } = data;
  const cur = member.current;
  const band = member.band && BANDS[member.band];

  const checkIn = async () => {
    try {
      await api.post('/attendance', { memberId: member._id });
      toast.success(`${member.name} checked in`);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const archive = async () => {
    if (!window.confirm(`Archive ${member.name}? Their payment history stays in your reports.`)) return;
    try {
      await api.delete(`/members/${member._id}`);
      toast.success('Member archived');
      navigate('/members');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const removePayment = async (sub, p) => {
    if (!window.confirm(`Delete the ${money(p.amount)} payment from ${date(p.paidAt)}?`)) return;
    try {
      await api.delete(`/subscriptions/${sub._id}/payments/${p._id}`);
      toast.success('Payment removed');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <Link to="/members" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Members
      </Link>

      {/* Header */}
      <Card className="relative mb-6 overflow-hidden p-5 sm:p-6">
        {band && <div className={cx('absolute inset-x-0 top-0 h-1', band.bar)} />}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={member.name} className="size-16 text-lg" />
            <div className="min-w-0">
              <h1 className="font-display text-4xl leading-none">{member.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                <span>{member.memberCode}</span>
                <a href={`tel:${member.phone}`} className="inline-flex items-center gap-1 hover:text-fg">
                  <Phone className="size-3.5" /> {member.phone}
                </a>
                {member.email && (
                  <a href={`mailto:${member.email}`} className="inline-flex items-center gap-1 hover:text-fg">
                    <Mail className="size-3.5" /> {member.email}
                  </a>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <BandBadge band={member.band} daysLeft={member.daysLeft} />
                {member.goal && <Badge tone="volt">{titleCase(member.goal)}</Badge>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={CalendarCheck} onClick={checkIn} disabled={member.membershipStatus !== 'active'}>
              Check-in
            </Button>
            {cur?.dueAmount > 0 && (
              <Button variant="secondary" icon={HandCoins} onClick={() => setPaying(subscriptions.find((s) => s._id === cur._id))}>
                Collect {money(cur.dueAmount)}
              </Button>
            )}
            <Button icon={RefreshCw} onClick={() => setRenewing(true)}>
              {cur ? 'Renew / new plan' : 'Assign plan'}
            </Button>
            <Button variant="ghost" icon={Pencil} onClick={() => setEditing(true)} aria-label="Edit member" />
            {can('owner', 'manager') && <Button variant="ghost" icon={Archive} onClick={archive} aria-label="Archive member" />}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Lifetime value */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Total paid" value={money(member.totals.totalPaid)} tone="text-volt" />
            <Stat label="Purchases" value={member.totals.purchases} />
            <Stat label="Pending due" value={money(member.totals.totalDue)} tone={member.totals.totalDue > 0 ? 'text-critical' : ''} />
            <Stat label="Visits (30d)" value={attendance.last30Days} />
          </div>

          {/* Subscription history */}
          <Card>
            <CardHeader title="Subscription & payment history" subtitle="Every plan this member has taken" />
            {subscriptions.length === 0 ? (
              <Empty title="No plans yet" action={<Button onClick={() => setRenewing(true)}>Assign a plan</Button>} />
            ) : (
              <ol className="space-y-3 p-5">
                {subscriptions.map((s) => (
                  <li key={s._id} className={cx('rounded-xl border border-line bg-ink/40 p-4', s.isCancelled && 'opacity-50')}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {s.planName} {s.isCancelled && <Badge>Cancelled</Badge>}
                        </p>
                        <p className="text-xs text-muted tabular">
                          {date(s.startDate)} → {date(s.endDate)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold tabular">
                          {money(s.amountPaid)} <span className="text-muted font-normal">/ {money(s.finalAmount)}</span>
                        </p>
                        <div className="mt-1 flex justify-end gap-2">
                          <FeeBadge status={s.feeStatus} />
                          {s.discount > 0 && <Badge>-{money(s.discount)}</Badge>}
                        </div>
                      </div>
                    </div>
                    {s.payments.length > 0 && (
                      <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                        {s.payments.map((p) => (
                          <li key={p._id} className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-muted">
                              {dateTime(p.paidAt)} · {titleCase(p.mode)}
                              {p.reference && ` · ${p.reference}`}
                            </span>
                            <span className="flex items-center gap-2">
                              <span className="font-semibold tabular text-good">+{money(p.amount)}</span>
                              {can('owner') && (
                                <button onClick={() => removePayment(s, p)} className="text-muted hover:text-critical" aria-label="Delete payment">
                                  <Trash2 className="size-3.5" />
                                </button>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {!s.isCancelled && s.dueAmount > 0 && (
                      <Button size="sm" variant="secondary" icon={HandCoins} className="mt-3" onClick={() => setPaying(s)}>
                        Collect due {money(s.dueAmount)}
                      </Button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          {/* Plan breakdown */}
          <Card>
            <CardHeader title="Plans taken" subtitle="How many times and total paid" />
            <ul className="space-y-2 p-5">
              {planBreakdown.length === 0 && <li className="text-sm text-muted">No purchases yet.</li>}
              {planBreakdown.map((p) => (
                <li key={p.planName} className="flex items-center justify-between rounded-xl bg-ink/40 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold">{p.planName}</p>
                    <p className="text-xs text-muted">
                      {p.times}× taken · billed {money(p.billed)}
                    </p>
                  </div>
                  <span className="font-semibold tabular text-volt">{money(p.paid)}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Profile" />
            <dl className="space-y-3 p-5 text-sm">
              {[
                ['Joined', dateTime(member.joinedAt)],
                ['Gender', titleCase(member.gender || '—')],
                ['Date of birth', date(member.dob)],
                ['Address', member.address || '—'],
                ['Emergency contact', member.emergencyContact?.name ? `${member.emergencyContact.name} · ${member.emergencyContact.phone || ''}` : '—'],
                ['Health notes', member.healthNotes || '—'],
                ['Total visits', attendance.total],
                ['Last visit', dateTime(attendance.lastCheckInAt)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>

      <MemberFormModal open={editing} onClose={() => setEditing(false)} member={member} onSaved={reload} />
      <SubscriptionModal open={renewing} onClose={() => setRenewing(false)} member={member} onSaved={reload} />
      <PaymentModal open={Boolean(paying)} onClose={() => setPaying(null)} subscription={paying} memberName={member.name} onSaved={reload} />
    </>
  );
}
