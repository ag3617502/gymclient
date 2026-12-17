import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { api, errorMessage } from '../lib/api';
import { GOALS, PAYMENT_MODES, money, titleCase, todayISO } from '../lib/format';
import { Button, Input, Modal, Select, Textarea } from './ui';

/** Loads active plans once per modal open. */
function usePlans(open) {
  const [plans, setPlans] = useState([]);
  useEffect(() => {
    if (!open) return;
    api.get('/plans').then((r) => setPlans(r.data.items.filter((p) => p.isActive))).catch(() => {});
  }, [open]);
  return plans;
}

const planLabel = (p) => `${p.name} · ${money(p.price)}`;

/** Plan + discount + first payment fields, shared by "new member" and "renew". */
function PlanFields({ plans, value, onChange, showStart = true }) {
  const plan = plans.find((p) => p._id === value.planId);
  const total = plan ? Math.max(0, plan.price - (Number(value.discount) || 0)) : 0;
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });

  return (
    <div className="space-y-4">
      <Select label="Plan" required value={value.planId} onChange={set('planId')} placeholder="Select a plan" options={plans.map((p) => ({ value: p._id, label: planLabel(p) }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        {showStart && <Input label="Start date" type="date" value={value.startDate} onChange={set('startDate')} hint="Leave empty to continue after the current plan" />}
        <Input label="Discount" type="number" min="0" value={value.discount} onChange={set('discount')} />
      </div>
      {plan && (
        <div className="flex items-center justify-between rounded-xl border border-volt/30 bg-volt/5 px-4 py-3">
          <span className="text-sm text-muted">Amount payable</span>
          <span className="font-display text-3xl leading-none text-volt">{money(total)}</span>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Amount received now" type="number" min="0" max={total || undefined} value={value.amount} onChange={set('amount')} hint="Enter 0 if the fee is still pending" />
        <Select label="Payment mode" value={value.mode} onChange={set('mode')} options={PAYMENT_MODES} />
      </div>
    </div>
  );
}

const emptyPlan = () => ({ planId: '', startDate: '', discount: '0', amount: '', mode: 'upi' });

function toSubscriptionPayload(v) {
  const amount = Number(v.amount) || 0;
  return {
    planId: v.planId,
    ...(v.startDate && { startDate: v.startDate }),
    discount: Number(v.discount) || 0,
    ...(amount > 0 && { payment: { amount, mode: v.mode } }),
  };
}

// ---------- Member create / edit ----------
const emptyMember = { name: '', phone: '', email: '', gender: '', dob: '', goal: 'fitness', address: '', healthNotes: '', ecName: '', ecPhone: '' };

export function MemberFormModal({ open, onClose, onSaved, member }) {
  const editing = Boolean(member);
  const plans = usePlans(open && !editing);
  const [form, setForm] = useState(emptyMember);
  const [withPlan, setWithPlan] = useState(true);
  const [plan, setPlan] = useState(emptyPlan());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPlan(emptyPlan());
    setWithPlan(true);
    setForm(
      member
        ? {
            ...emptyMember,
            ...Object.fromEntries(Object.entries(member).filter(([k]) => k in emptyMember && member[k] != null)),
            dob: member.dob ? member.dob.slice(0, 10) : '',
            ecName: member.emergencyContact?.name || '',
            ecPhone: member.emergencyContact?.phone || '',
          }
        : emptyMember,
    );
  }, [open, member]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const { ecName, ecPhone, ...rest } = form;
    const body = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== ''));
    if (ecName || ecPhone) body.emergencyContact = { name: ecName, phone: ecPhone };
    if (!editing && withPlan) {
      if (!plan.planId) return toast.error('Select a plan or untick "Assign a plan now"');
      body.subscription = toSubscriptionPayload(plan);
    }
    setBusy(true);
    try {
      const res = editing ? await api.patch(`/members/${member._id}`, body) : await api.post('/members', body);
      toast.success(editing ? 'Member updated' : 'Member added');
      onSaved?.(res.data.member);
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={editing ? 'Edit member' : 'New member'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="member-form" loading={busy}>
            {editing ? 'Save changes' : 'Add member'}
          </Button>
        </>
      }
    >
      <form id="member-form" onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" required value={form.name} onChange={set('name')} />
          <Input label="Phone" required inputMode="tel" value={form.phone} onChange={set('phone')} />
          <Input label="Email" type="email" value={form.email} onChange={set('email')} />
          <Select
            label="Gender"
            value={form.gender}
            onChange={set('gender')}
            placeholder="—"
            options={[
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
              { value: 'other', label: 'Other' },
            ]}
          />
          <Input label="Date of birth" type="date" max={todayISO()} value={form.dob} onChange={set('dob')} />
          <Select label="Goal" value={form.goal} onChange={set('goal')} options={GOALS.map((g) => ({ value: g, label: titleCase(g) }))} />
          <Input label="Emergency contact name" value={form.ecName} onChange={set('ecName')} />
          <Input label="Emergency contact phone" inputMode="tel" value={form.ecPhone} onChange={set('ecPhone')} />
        </div>
        <Input label="Address" value={form.address} onChange={set('address')} />
        <Textarea label="Health notes / injuries" value={form.healthNotes} onChange={set('healthNotes')} />

        {!editing && (
          <div className="rounded-xl border border-line bg-ink/40 p-4">
            <label className="mb-4 flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="size-4 accent-[#c6ff00]" checked={withPlan} onChange={(e) => setWithPlan(e.target.checked)} />
              Assign a plan now
            </label>
            {withPlan && <PlanFields plans={plans} value={plan} onChange={setPlan} />}
          </div>
        )}
      </form>
    </Modal>
  );
}

// ---------- Sell / renew plan ----------
export function SubscriptionModal({ open, onClose, onSaved, member }) {
  const plans = usePlans(open);
  const [plan, setPlan] = useState(emptyPlan());
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setPlan({ ...emptyPlan(), planId: member?.current?.planId || '' });
  }, [open, member]);

  const submit = async (e) => {
    e.preventDefault();
    if (!plan.planId) return toast.error('Select a plan');
    setBusy(true);
    try {
      await api.post('/subscriptions', { memberId: member._id, ...toSubscriptionPayload(plan) });
      toast.success('Plan added');
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Renew · ${member?.name || ''}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="sub-form" loading={busy}>
            Save plan
          </Button>
        </>
      }
    >
      <form id="sub-form" onSubmit={submit}>
        <PlanFields plans={plans} value={plan} onChange={setPlan} />
      </form>
    </Modal>
  );
}

// ---------- Record payment against a subscription ----------
export function PaymentModal({ open, onClose, onSaved, subscription, memberName }) {
  const due = subscription ? subscription.finalAmount - subscription.amountPaid : 0;
  const [form, setForm] = useState({ amount: '', mode: 'upi', paidAt: todayISO(), reference: '' });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setForm({ amount: String(due || ''), mode: 'upi', paidAt: todayISO(), reference: '' });
  }, [open, due]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/subscriptions/${subscription._id}/payments`, {
        amount: Number(form.amount),
        mode: form.mode,
        paidAt: form.paidAt,
        ...(form.reference && { reference: form.reference }),
      });
      toast.success('Payment recorded');
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const summary = useMemo(
    () =>
      subscription && [
        ['Plan', subscription.planName],
        ['Total', money(subscription.finalAmount)],
        ['Paid', money(subscription.amountPaid)],
        ['Due', money(due)],
      ],
    [subscription, due],
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Collect fee${memberName ? ` · ${memberName}` : ''}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="pay-form" loading={busy}>
            Record payment
          </Button>
        </>
      }
    >
      {summary && (
        <dl className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line bg-ink/40 p-3">
              <dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt>
              <dd className={`mt-1 text-sm font-semibold ${k === 'Due' ? 'text-critical' : ''}`}>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <form id="pay-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Input label="Amount" type="number" min="1" max={due} required value={form.amount} onChange={set('amount')} />
        <Select label="Mode" value={form.mode} onChange={set('mode')} options={PAYMENT_MODES} />
        <Input label="Date" type="date" max={todayISO()} required value={form.paidAt} onChange={set('paidAt')} />
        <Input label="Reference (UPI / txn id)" value={form.reference} onChange={set('reference')} />
      </form>
    </Modal>
  );
}
