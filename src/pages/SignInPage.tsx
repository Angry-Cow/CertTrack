import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function SignInPage() {
  const { signIn, user, isAdmin, tenant } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // When auth state updates after sign-in, redirect to the right place
  useEffect(() => {
    if (user) {
      if (isAdmin) navigate('/admin', { replace: true });
      else if (tenant?.slug) navigate(`/${tenant.slug}/admin`, { replace: true });
      else navigate('/admin', { replace: true });
    }
  }, [user, isAdmin, tenant, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error: signInError } = await signIn(email, password);
    setLoading(false);
    if (signInError) {
      setError(signInError);
    }
    // No navigate here — the useEffect above handles it when auth state updates
  };

  return (
    <div className="min-h-screen hero-gradient flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-white/60 hover:text-white mb-8 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>

        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-7 h-7 text-gold" />
            <span className="font-black text-xl text-navy">Certification<span className="text-gold">Tracker</span></span>
          </div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">Welcome back</h1>
          <p className="text-sm text-text-muted mb-6" style={{ fontFamily: 'var(--font-secondary)' }}>
            Sign in to manage your certifications.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="form-label">Email</label>
              <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input type="password" className="form-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password" required />
            </div>
            {error && <div className="text-sm rounded-lg p-3" style={{ color: '#b91c1c', background: '#fef2f2' }}>{error}</div>}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in...' : 'Sign In'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-sm text-text-muted text-center mt-6">
            Don't have an account?{' '}
            <Link to="/signup" className="text-navy font-semibold hover:underline" style={{ color: '#0369a1' }}>Sign up free</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
