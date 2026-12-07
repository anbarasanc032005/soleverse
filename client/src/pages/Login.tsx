import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '@/store/AppContext';
import { Button, Field, Input } from '@/components/ui';

export default function Login() {
  const { login } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const next = new URLSearchParams(location.search).get('next') || '/account';
  const isAdminLogin = next.startsWith('/admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate(next, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-x py-14">
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-white p-7 shadow-soft">
        <p className="label mb-2">{isAdminLogin ? 'Restricted access' : 'Welcome back'}</p>
        <h1 className="font-sora text-2xl font-semibold">
          {isAdminLogin ? 'Administrator sign in' : 'Sign in to SOLEVERSE'}
        </h1>
        <p className="mt-2 text-[13.5px] text-muted">
          {isAdminLogin
            ? 'The admin dashboard is private. Sign in with the administrator account to continue.'
            : 'Track orders, save your wishlist and checkout faster.'}
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Field label="Email" required>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
          </Field>
          <Field label="Password" required>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Your password" />
          </Field>
          {error && <p className="text-[12.5px] text-coral">{error}</p>}
          <Button type="submit" loading={loading} full className="py-3">Sign in</Button>
        </form>
        {!isAdminLogin && (
          <p className="mt-5 text-center text-[13px] text-muted">
            New here? <Link to={`/register?next=${encodeURIComponent(next)}`} className="text-accent hover:underline">Create an account</Link>
          </p>
        )}
      </div>
    </div>
  );
}
