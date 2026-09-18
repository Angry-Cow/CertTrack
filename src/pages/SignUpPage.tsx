import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

export default function SignUpPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    if (!slug) { setSlugAvailable(null); return; }
    const timer = setTimeout(async () => {
      const { data } = await supabase.rpc('is_slug_available', { check_slug: slug.toLowerCase() });
      setSlugAvailable(!!data);
    }, 400);
    return () => clearTimeout(timer);
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password || !fullName || !slug) {
      setError('All fields are required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    const { error: signUpError } = await signUp(email, password, fullName, slug.toLowerCase());
    setLoading(false);
    if (signUpError) {
      setError(signUpError);
    } else {
      navigate('/signin');
    }
  };

  return (
    <div className="min-h-screen hero-gradient flex items-center justify-center p-4 py-8">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-white/60 hover:text-white mb-8 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>

        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-7 h-7 text-gold" />
            <span className="font-black text-xl text-navy">Certification<span className="text-gold">Tracker</span></span>
          </div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">Create your account</h1>
          <p className="text-sm text-text-muted mb-6" style={{ fontFamily: 'var(--font-secondary)' }}>
            Start with the Free plan. Upgrade anytime for $9.99/year.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="form-label">Full Name</label>
              <input className="form-input" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Jane Doe" required />
            </div>
            <div>
              <label className="form-label">Profile URL Slug</label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-text-muted whitespace-nowrap">/</span>
                <input
                  className="form-input"
                  value={slug}
                  onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                  placeholder="jane-doe"
                  required
                />
              </div>
              <p className="form-hint">This will be your public profile URL.</p>
              {slugAvailable === true && slug && <p className="form-hint" style={{ color: '#16a34a' }}>Available</p>}
              {slugAvailable === false && slug && <p className="form-hint" style={{ color: '#b91c1c' }}>Already taken</p>}
            </div>
            <div>
              <label className="form-label">Email</label>
              <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input type="password" className="form-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 6 characters" required />
            </div>
            {error && <div className="text-sm rounded-lg p-3" style={{ color: '#b91c1c', background: '#fef2f2' }}>{error}</div>}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Creating...' : 'Create Account'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 p-4 bg-sky-light rounded-xl" style={{ background: '#e0f2fe' }}>
            <div className="text-sm font-semibold text-navy mb-2">Free plan includes:</div>
            <ul className="space-y-1.5">
              <li className="flex items-center gap-2 text-sm text-text-body"><Check className="w-4 h-4 text-gold" /> 2 preset categories</li>
              <li className="flex items-center gap-2 text-sm text-text-body"><Check className="w-4 h-4 text-gold" /> Up to 5 certifications</li>
              <li className="flex items-center gap-2 text-sm text-text-body"><Check className="w-4 h-4 text-gold" /> Public profile with passcode option</li>
            </ul>
          </div>

          <p className="text-sm text-text-muted text-center mt-6">
            Already have an account?{' '}
            <Link to="/signin" className="font-semibold hover:underline" style={{ color: '#0369a1' }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
