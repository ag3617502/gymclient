import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { api, errorMessage } from '../lib/api';
import { money, num } from '../lib/format';
import { Badge, Button, Card, Empty, ErrorBox, Input, Modal, PageHeader, Spinner, Textarea, cx } from '../components/ui';

const blank = { name: '', price: '', durationMonths: '1', durationDays: '0', description: '', features: '', color: '#c6ff00', isActive: true };

function PlanModal({ open, onClose, plan, onSaved }) {
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setF(plan ? { ...blank, ...plan, price: String(plan.price), durationMonths: String(plan.durationMonths), durationDays: String(plan.durationDays), features: (plan.features || []).join('\n') } : blank);
  }, [open, plan]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const body = {
      name: f.name,
      price: Number(f.price),
      durationMonths: Number(f.durationMonths) || 0,
      durationDays: Number(f.durationDays) || 0,
      description: f.description,
      color: f.color,
      isActive: f.isActive,
      features: f.features.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    setBusy(true);
    try {
      if (plan) await api.patch(`/plans/${plan._id}`, body);
      else await api.post('/plans', body);
      toast.success('Plan saved');
      onSaved();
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
      title={plan ? 'Edit plan' : 'New plan'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="plan-form" loading={busy}>
            Save
          </Button>
        </>
      }
    >
      <form id="plan-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" required value={f.name} onChange={set('name')} />
          <Input label="Price" type="number" min="0" required value={f.price} onChange={set('price')} />
          <Input label="Duration (months)" type="number" min="0" max="60" value={f.durationMonths} onChange={set('durationMonths')} />
          <Input label="+ extra days" type="number" min="0" max="365" value={f.durationDays} onChange={set('durationDays')} />
        </div>
        <Input label="Short description" value={f.description} onChange={set('description')} />
        <Textarea label="Features (one per line)" value={f.features} onChange={set('features')} />
        <div className="flex items-center justify-between gap-4">
          <label className="flex items-center gap-3 text-sm">
            <span className="text-muted">Accent</span>
            <input type="color" value={f.color} onChange={set('color')} className="h-9 w-14 cursor-pointer rounded border border-line bg-transparent" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[#c6ff00]" checked={f.isActive} onChange={(e) => setF((x) => ({ ...x, isActive: e.target.checked }))} />
            Available for sale
          </label>
        </div>
      </form>
    </Modal>
  );
}

const duration = (p) => [p.durationMonths && `${p.durationMonths} month${p.durationMonths > 1 ? 's' : ''}`, p.durationDays && `${p.durationDays} days`].filter(Boolean).join(' + ');

export default function Plans() {
  const { can } = useAuth();
  const { data, loading, error, reload } = useFetch('/plans');
  const [editing, setEditing] = useState(undefined);
  const manage = can('owner', 'manager');

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? If it has been sold before it will be deactivated instead.`)) return;
    try {
      const r = await api.delete(`/plans/${p._id}`);
      toast.success(r.data.deactivated ? 'Plan deactivated (it has sales history)' : 'Plan deleted');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Plans" subtitle="The membership packages you sell.">
        {manage && (
          <Button icon={Plus} onClick={() => setEditing(null)}>
            New plan
          </Button>
        )}
      </PageHeader>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? (
        <Spinner />
      ) : !data?.items.length ? (
        <Card>
          <Empty icon={Tags} title="No plans yet" />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {data.items.map((p) => (
            <Card key={p._id} className={cx('relative flex flex-col overflow-hidden', !p.isActive && 'opacity-60')}>
              <div className="h-1.5" style={{ background: p.color }} />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-3xl leading-none">{p.name}</h3>
                    <p className="mt-1 text-xs text-muted">{duration(p)}</p>
                  </div>
                  {!p.isActive && <Badge>Inactive</Badge>}
                </div>
                <p className="mt-4 font-display text-5xl leading-none text-volt">{money(p.price)}</p>
                {p.description && <p className="mt-2 text-sm text-muted">{p.description}</p>}
                <ul className="mt-4 flex-1 space-y-1.5">
                  {p.features.map((ft) => (
                    <li key={ft} className="flex items-center gap-2 text-sm">
                      <Check className="size-4 text-volt" /> {ft}
                    </li>
                  ))}
                </ul>
                <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Active</dt>
                    <dd className="font-semibold tabular">{num(p.stats.active)}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Sold</dt>
                    <dd className="font-semibold tabular">{num(p.stats.sold)}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-muted">Revenue</dt>
                    <dd className="font-semibold tabular">{money(p.stats.collected, { compact: true })}</dd>
                  </div>
                </dl>
                {manage && (
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant="secondary" icon={Pencil} className="flex-1" onClick={() => setEditing(p)}>
                      Edit
                    </Button>
                    {can('owner') && <Button size="sm" variant="ghost" icon={Trash2} onClick={() => remove(p)} aria-label={`Delete ${p.name}`} />}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <PlanModal open={editing !== undefined} plan={editing} onClose={() => setEditing(undefined)} onSaved={reload} />
    </>
  );
}
