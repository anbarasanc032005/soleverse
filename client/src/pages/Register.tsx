import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '@/store/AppContext';
import { Button, Field, Input } from '@/components/ui';

export default function Register() {
  const { register } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const next = new URLSearchParams(location.search).get('next') || '/account';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, phone: form.phone.trim() || undefined });
      navigate(next, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-x py-14">
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-white p-7 shadow-soft">
        <p className="label mb-2">Create account</p>
        <h1 className="font-sora text-2xl font-semibold">Join SOLEVERSE</h1>
        <p className="mt-2 text-[13.5px] text-muted">Save designs, track orders and checkout faster.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Field label="Full name" required><Input value={form.name} onChange={(e) => set('name', e.target.value)} required placeholder="Your name" /></Field>
          <Field label="Email" required><Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required placeholder="you@example.com" /></Field>
          <Field label="Mobile number" hint="Optional, 10 digits"><Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="9876543210" /></Field>
          <Field label="Password" required hint="At least 8 characters with a letter and a number">
            <Input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required placeholder="Create a password" />
          </Field>
          {error && <p className="text-[12.5px] text-coral">{error}</p>}
          <Button type="submit" loading={loading} full className="py-3">Create account</Button>
        </form>
        <p className="mt-5 text-center text-[13px] text-muted">
          Already have an account? <Link to={`/login?next=${encodeURIComponent(next)}`} className="text-accent hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
