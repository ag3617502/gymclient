import { useEffect, useId } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Clock, Loader2, X } from 'lucide-react';
import { daysLeftText, initials } from '../lib/format';

const cx = (...c) => c.filter(Boolean).join(' ');
export { cx };

// ---------- Buttons ----------
const VARIANTS = {
  primary: 'bg-volt text-ink hover:bg-[#d4ff3d] font-semibold shadow-[0_0_0_1px_rgba(198,255,0,.4),0_8px_24px_-8px_rgba(198,255,0,.5)]',
  secondary: 'bg-surface-2 text-fg border border-line hover:border-[#3a3a42] hover:bg-[#222228]',
  ghost: 'text-muted hover:text-fg hover:bg-surface-2',
  danger: 'bg-critical/10 text-critical border border-critical/30 hover:bg-critical/20',
};

export function Button({ variant = 'primary', size = 'md', loading, icon: Icon, children, className, ...props }) {
  const sizes = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-base gap-2' };
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        VARIANTS[variant],
        sizes[size],
        className,
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className="size-4" />}
      {children}
    </button>
  );
}

// ---------- Surfaces ----------
export function Card({ className, children, ...props }) {
  return (
    <div className={cx('rounded-2xl border border-line bg-surface/90 backdrop-blur', className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, icon: Icon }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-volt/10 text-volt">
            <Icon className="size-4.5" />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="font-semibold text-fg truncate">{title}</h3>
          {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-4xl sm:text-5xl leading-none text-fg">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Headline number tile. `tone` tints the icon only; the number stays in text ink. */
export function StatCard({ label, value, hint, icon: Icon, tone = 'volt', onClick }) {
  const tones = {
    volt: 'bg-volt/10 text-volt',
    blaze: 'bg-blaze/10 text-blaze',
    good: 'bg-good/10 text-good',
    critical: 'bg-critical/10 text-critical',
    serious: 'bg-serious/10 text-serious',
    warning: 'bg-warning/10 text-warning',
    muted: 'bg-surface-2 text-muted',
  };
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={cx(
        'group relative overflow-hidden rounded-2xl border border-line bg-surface p-4 sm:p-5 text-left w-full',
        onClick && 'hover:border-volt/40 transition-colors cursor-pointer',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
        {Icon && (
          <span className={cx('grid size-8 place-items-center rounded-lg', tones[tone])}>
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-3xl sm:text-4xl leading-none text-fg">{value}</p>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </Tag>
  );
}

// ---------- Form controls ----------
const fieldBase =
  'w-full h-10 rounded-lg border border-line bg-ink/60 px-3 text-sm text-fg placeholder:text-[#5c5c64] focus:border-volt/60 focus:outline-none focus:ring-2 focus:ring-volt/20 transition';

export function Field({ label, error, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>}
      {children}
      {error ? <span className="mt-1 block text-xs text-critical">{error}</span> : hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Input({ label, error, hint, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      <input className={fieldBase} {...props} />
    </Field>
  );
}

export function Select({ label, error, hint, className, options, placeholder, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      <select className={cx(fieldBase, 'pr-8')} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Textarea({ label, className, ...props }) {
  return (
    <Field label={label} className={className}>
      <textarea className={cx(fieldBase, 'h-auto min-h-20 py-2')} {...props} />
    </Field>
  );
}

/** Pill-style segmented control for quick filters. */
export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cx('inline-flex flex-wrap gap-1 rounded-xl border border-line bg-ink/60 p-1', className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
            value === o.value ? 'bg-volt text-ink' : 'text-muted hover:text-fg',
          )}
        >
          {o.label}
          {o.count !== undefined && <span className={cx('ml-1.5 tabular', value === o.value ? 'text-ink/70' : 'text-[#6b6b73]')}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- Feedback ----------
export function Spinner({ className }) {
  return (
    <div className={cx('grid place-items-center py-16', className)}>
      <Loader2 className="size-7 animate-spin text-volt" />
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-surface-2 text-muted">
          <Icon className="size-6" />
        </span>
      )}
      <p className="font-semibold text-fg">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-critical/30 bg-critical/10 px-4 py-3 text-sm text-critical">
      <span>{message}</span>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

// ---------- Badges ----------
const BADGE = {
  paid: 'bg-good/10 text-good border-good/30',
  partial: 'bg-warning/10 text-warning border-warning/30',
  unpaid: 'bg-critical/10 text-critical border-critical/30',
  active: 'bg-good/10 text-good border-good/30',
  expired: 'bg-critical/10 text-critical border-critical/30',
  none: 'bg-surface-2 text-muted border-line',
  neutral: 'bg-surface-2 text-muted border-line',
  volt: 'bg-volt/10 text-volt border-volt/30',
};

export function Badge({ tone = 'neutral', children, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap', BADGE[tone], className)}>
      {children}
    </span>
  );
}

export const FeeBadge = ({ status }) => (status ? <Badge tone={status}>{status}</Badge> : <Badge>—</Badge>);

/**
 * Expiry band chip. Red: expired / ends today. Orange: 1–2 days. Yellow: 3–5 days.
 * Colour is always paired with an icon and text so it never carries meaning alone.
 */
export const BANDS = {
  red: { cls: 'bg-critical/12 text-critical border-critical/40', bar: 'bg-critical', icon: AlertOctagon, label: 'Expired / today' },
  orange: { cls: 'bg-serious/12 text-serious border-serious/40', bar: 'bg-serious', icon: AlertTriangle, label: '1–2 days left' },
  yellow: { cls: 'bg-warning/12 text-warning border-warning/40', bar: 'bg-warning', icon: Clock, label: '3–5 days left' },
  green: { cls: 'bg-good/10 text-good border-good/30', bar: 'bg-good', icon: CheckCircle2, label: 'Active' },
};

export function BandBadge({ band, daysLeft }) {
  if (!band) return <Badge>No plan</Badge>;
  const b = BANDS[band];
  const Icon = b.icon;
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap', b.cls)}>
      <Icon className="size-3.5" />
      {daysLeftText(daysLeft)}
    </span>
  );
}

export function Avatar({ name, className }) {
  return (
    <span className={cx('grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-volt/25 to-blaze/20 text-xs font-bold text-fg ring-1 ring-line', className)}>
      {initials(name)}
    </span>
  );
}

// ---------- Modal ----------
export function Modal({ open, onClose, title, children, footer, wide }) {
  const id = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        onMouseDown={(e) => e.stopPropagation()}
        className={cx(
          'flex max-h-[92vh] w-full flex-col rounded-t-2xl sm:rounded-2xl border border-line bg-surface shadow-2xl',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id={id} className="font-display text-2xl leading-none">
            {title}
          </h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

// ---------- Table helpers ----------
export function Pagination({ page, pages, total, onPage }) {
  if (!pages || pages <= 1) return total ? <p className="px-5 py-3 text-xs text-muted">{total} records</p> : null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-xs text-muted">
      <span>
        Page {page} of {pages} · {total} records
      </span>
      <div className="flex gap-1">
        <Button size="sm" variant="secondary" icon={ChevronLeft} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page" />
        <Button size="sm" variant="secondary" icon={ChevronRight} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page" />
      </div>
    </div>
  );
}

export const Th = ({ children, className }) => (
  <th className={cx('px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted whitespace-nowrap', className)}>{children}</th>
);
export const Td = ({ children, className }) => <td className={cx('px-4 py-3 text-sm whitespace-nowrap', className)}>{children}</td>;

export function Table({ head, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px]">
        <thead className="border-b border-line bg-ink/40">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
