import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, BarChart3, Bell, Building2, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/api';
import { Brand } from '../components/Layout';
import { Button, Input } from '../components/ui';

const PERKS = [
  { icon: Users, text: 'Every member, plan and payment in one place' },
  { icon: Bell, text: 'Colour-coded fee alerts before memberships lapse' },
  { icon: BarChart3, text: 'Know your best-selling plans and peak hours' },
  { icon: Building2, text: 'Built for many gyms, each with private data' },
];

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ gymName: '', ownerName: '', email: '', phone: '', city: '', password: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else {
        const { gymName, ownerName, email, phone, city, password } = form;
        await register({
          gymName,
          ownerName,
          email,
          password,
          ...(phone && { phone }),
          ...(city && { city }),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        toast.success('Welcome aboard! Your gym is ready.');
      }
      navigate('/');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      {/* Hero */}
      <div className="relative hidden overflow-hidden border-r border-line bg-surface lg:flex lg:flex-col lg:justify-between p-12">
        <div className="hazard absolute inset-x-0 top-0 h-2 opacity-90" />
        <Brand />
        <div>
          <h1 className="font-display text-7xl xl:text-8xl leading-[0.9]">
            Run your gym
            <br />
            <span className="text-volt">like a machine.</span>
          </h1>
          <ul className="mt-10 space-y-4">
            {PERKS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-muted">
                <span className="grid size-9 place-items-center rounded-lg bg-volt/10 text-volt">
                  <Icon className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()} IronDesk</p>
        <div className="pointer-events-none absolute -bottom-24 -right-24 size-96 rounded-full bg-volt/10 blur-3xl" />
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-5 py-10">
        <form onSubmit={submit} className="w-full max-w-md">
          <Brand className="mb-10 lg:hidden" />
          <h2 className="font-display text-5xl leading-none">{isLogin ? 'Welcome back' : 'Register your gym'}</h2>
          <p className="mb-8 mt-2 text-sm text-muted">
            {isLogin ? 'Log in to your gym dashboard.' : '14-day free trial. Your data stays private to your gym.'}
          </p>

          <div className="space-y-4">
            {!isLogin && (
              <>
                <Input label="Gym name" required value={form.gymName} onChange={set('gymName')} placeholder="Iron Forge Fitness" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Your name" required value={form.ownerName} onChange={set('ownerName')} />
                  <Input label="City" value={form.city} onChange={set('city')} />
                </div>
                <Input label="Phone" value={form.phone} onChange={set('phone')} inputMode="tel" />
              </>
            )}
            <Input label="Email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
            <Input
              label="Password"
              type="password"
              required
              minLength={isLogin ? 1 : 8}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={form.password}
              onChange={set('password')}
              hint={!isLogin ? 'At least 8 characters, with a letter and a number' : undefined}
            />
          </div>

          <Button type="submit" size="lg" className="mt-6 w-full" loading={busy}>
            {isLogin ? 'Log in' : 'Create gym account'} <ArrowRight className="size-4" />
          </Button>

          <p className="mt-6 text-center text-sm text-muted">
            {isLogin ? "Don't have an account? " : 'Already registered? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-semibold text-volt hover:underline">
              {isLogin ? 'Register your gym' : 'Log in'}
            </Link>
          </p>

          {import.meta.env.DEV && isLogin && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, email: 'owner@ironforge.demo', password: 'Demo@1234' }))}
              className="mt-6 w-full rounded-xl border border-dashed border-line px-4 py-3 text-left text-xs text-muted hover:border-volt/50"
            >
              <span className="font-semibold text-fg">Dev demo:</span> owner@ironforge.demo / Demo@1234 (click to fill)
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
