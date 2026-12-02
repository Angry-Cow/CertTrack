import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Award, FileText, Lock, Mail, Check, ChevronDown,
  Menu, X, ArrowRight, User, Building2, BadgeCheck, Eye, Download,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

export default function LandingPage() {
  const { user, tenant } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [signupOpen, setSignupOpen] = useState(false);

  return (
    <div className="min-h-screen bg-bg-light">
      <Navbar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      <Hero onSignup={() => setSignupOpen(true)} />
      <StatsBar />
      <Features />
      <HowItWorks />
      <Pricing onSignup={() => setSignupOpen(true)} />
      <Testimonials />
      <FAQ openFaq={openFaq} setOpenFaq={setOpenFaq} />
      <CTASection onSignup={() => setSignupOpen(true)} />
      <Footer />
      {signupOpen && <SignupModal onClose={() => setSignupOpen(false)} />}
    </div>
  );
}

function Navbar({ mobileMenuOpen, setMobileMenuOpen }: { mobileMenuOpen: boolean; setMobileMenuOpen: (v: boolean) => void }) {
  const { user, tenant } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${scrolled ? 'bg-navy shadow-lg' : 'bg-navy/95'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-gold" />
            <span className="text-white font-black text-xl tracking-tight">
              Certification<span className="text-gold">Tracker</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="nav-link text-sm">Features</a>
            <a href="#how-it-works" className="nav-link text-sm">How It Works</a>
            <a href="#pricing" className="nav-link text-sm">Pricing</a>
            <a href="#faq" className="nav-link text-sm">FAQ</a>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link to={`/${tenant?.slug ?? ''}/admin`} className="btn-primary text-sm">
                My Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/signin" className="nav-link text-sm">Sign In</Link>
                <Link to="/signup" className="btn-primary text-sm">Get Started</Link>
              </>
            )}
          </div>

          <button
            className="md:hidden text-white p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-navy border-t border-white/10 animate-fade-in">
          <div className="px-4 py-4 space-y-3">
            <a href="#features" className="nav-link block text-sm py-2" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a href="#how-it-works" className="nav-link block text-sm py-2" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
            <a href="#pricing" className="nav-link block text-sm py-2" onClick={() => setMobileMenuOpen(false)}>Pricing</a>
            <a href="#faq" className="nav-link block text-sm py-2" onClick={() => setMobileMenuOpen(false)}>FAQ</a>
            <div className="pt-3 border-t border-white/10 space-y-2">
              {user ? (
                <a href={`/${tenant?.slug ?? ''}/admin`} className="btn-primary w-full text-sm">My Dashboard</a>
              ) : (
                <>
                  <Link to="/signin" className="btn-ghost w-full text-sm" onClick={() => setMobileMenuOpen(false)}>Sign In</Link>
                  <Link to="/signup" className="btn-primary w-full text-sm" onClick={() => setMobileMenuOpen(false)}>Get Started</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

function Hero({ onSignup }: { onSignup: () => void }) {
  return (
    <section className="hero-gradient relative overflow-hidden pt-28 pb-20 md:pt-36 md:pb-28">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -right-10 w-[600px] h-[600px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(232,152,9,0.12) 0%, transparent 70%)' }} />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="eyebrow mb-4">Independent · Professional · Verified</div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white leading-[1.05] tracking-tight mb-6">
            Your certifications,<br />all in one place.
          </h1>
          <p className="text-lg md:text-xl text-white/80 leading-relaxed mb-8 max-w-2xl" style={{ fontFamily: 'var(--font-secondary)' }}>
            Certification Tracker lets professionals of all types list their personal
            certifications, training, and specializations — independent of any organization.
            Share a single link, control access, and send verified credentials on request.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a href="/signup" className="btn-primary text-base">
              Create Your Account <ArrowRight className="w-5 h-5" />
            </a>
            <a href="#how-it-works" className="btn-ghost text-base">
              See How It Works
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-6 mt-10 text-sm text-white/60">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-gold" /> Free plan available
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-gold" /> No organization required
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-gold" /> Passcode protection
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatsBar() {
  const stats = [
    { value: 'All', label: 'Disciplines' },
    { value: '10', label: 'Categories' },
    { value: 'Unlimited', label: 'Certifications (Paid)' },
    { value: '$9.99', label: 'Per Year' },
  ];
  return (
    <section className="bg-navy-deep py-8 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s, i) => (
            <div key={i} className="text-center">
              <div className="text-2xl md:text-3xl font-black text-gold">{s.value}</div>
              <div className="text-xs md:text-sm text-white/50 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  const features = [
    { icon: Award, title: 'Showcase Your Credentials', desc: 'List all your certifications, training, and specializations in one organized, professional profile.' },
    { icon: Building2, title: 'Independent of Organizations', desc: 'Your certifications belong to you, not tied to any particular organization or training provider.' },
    { icon: Lock, title: 'Passcode Protection', desc: 'Choose to make your page public or secure it with a passcode so only invited visitors can view.' },
    { icon: Mail, title: 'Email Certifications', desc: 'Send selected certifications as a PDF directly to any email address — no downloads from the page.' },
    { icon: Eye, title: 'View-Only Public Access', desc: 'Visitors can view your certifications but cannot download them. Right-click and similar functions are disabled.' },
    { icon: FileText, title: 'Organized by Category', desc: 'Group certifications into up to 10 custom categories for clean, professional presentation.' },
  ];
  return (
    <section id="features" className="py-20 md:py-28 bg-bg-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="eyebrow text-gold-600 mb-3" style={{ color: '#d97706' }}>Features</div>
          <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-4">Everything you need to manage credentials</h2>
          <p className="text-lg text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
            A complete platform for professionals who want to present their qualifications
            with confidence and control.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <div key={i} className="card-feature p-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-navy to-sky-dark flex items-center justify-center mb-4">
                <f.icon className="w-6 h-6 text-gold" />
              </div>
              <h3 className="text-xl font-bold text-text-dark mb-2">{f.title}</h3>
              <p className="text-text-body text-sm leading-relaxed" style={{ fontFamily: 'var(--font-secondary)' }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { num: '01', icon: User, title: 'Create Your Account', desc: 'Sign up for free and choose your custom URL slug. Your profile is created instantly with default Personal and Professional categories.' },
    { num: '02', icon: Award, title: 'Add Your Certifications', desc: 'Upload your certification photos, PDFs, and details. Organize them into custom categories for a clean presentation.' },
    { num: '03', icon: Eye, title: 'Share Your Link', desc: 'Share your public profile link with clients, employers, or anyone who needs to verify your credentials.' },
    { num: '04', icon: Mail, title: 'Send On Request', desc: 'When someone needs a copy, email certifications directly as a PDF — no downloads from your public page.' },
  ];
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="eyebrow mb-3" style={{ color: '#d97706' }}>How It Works</div>
          <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-4">Get started in minutes</h2>
          <p className="text-lg text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
            From signup to sharing your credentials in four simple steps.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((s, i) => (
            <div key={i} className="relative">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-navy flex items-center justify-center">
                  <s.icon className="w-6 h-6 text-gold" />
                </div>
                <span className="text-3xl font-black text-bg-muted">{s.num}</span>
              </div>
              <h3 className="text-lg font-bold text-text-dark mb-2">{s.title}</h3>
              <p className="text-sm text-text-body leading-relaxed" style={{ fontFamily: 'var(--font-secondary)' }}>{s.desc}</p>
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-6 -right-4 w-8 h-px bg-bg-muted" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing({ onSignup }: { onSignup: () => void }) {
  const plans = [
    {
      name: 'Free',
      price: '$0',
      period: 'forever',
      desc: 'Perfect for getting started',
      features: [
        '2 preset categories (Personal & Professional)',
        'Up to 5 certifications',
        'Public profile page',
        'Passcode protection option',
        'Email certifications feature',
      ],
      cta: 'Get Started Free',
      featured: false,
    },
    {
      name: 'Professional',
      price: '$9.99',
      period: 'per year',
      desc: 'For working professionals',
      features: [
        'Up to 10 custom categories',
        'Unlimited certifications',
        'Public profile page',
        'Passcode protection option',
        'Email certifications feature',
        'Priority support',
      ],
      cta: 'Start Free Trial',
      featured: true,
    },
  ];

  return (
    <section id="pricing" className="py-20 md:py-28 bg-bg-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="eyebrow mb-3" style={{ color: '#d97706' }}>Pricing</div>
          <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-4">Simple, transparent pricing</h2>
          <p className="text-lg text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
            Start free. Upgrade when you need more. No hidden fees.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {plans.map((p, i) => (
            <div key={i} className={`relative bg-white rounded-2xl p-8 ${p.featured ? 'border-2 border-gold shadow-gold-lg' : 'border border-gray-200 shadow-lg'}`}>
              {p.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 badge badge-gold">Most Popular</div>
              )}
              <h3 className="text-2xl font-bold text-text-primary mb-1">{p.name}</h3>
              <p className="text-sm text-text-muted mb-4" style={{ fontFamily: 'var(--font-secondary)' }}>{p.desc}</p>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-black text-navy">{p.price}</span>
                <span className="text-sm text-text-muted">/ {p.period}</span>
              </div>
              <ul className="space-y-3 mb-8">
                {p.features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-text-body">
                    <Check className="w-5 h-5 text-gold flex-shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link to="/signup" className={`w-full ${p.featured ? 'btn-primary' : 'btn-secondary'} text-base`}>
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const testimonials = [
    { initials: 'JD', name: 'John D.', role: 'Firearms Instructor, NJ', quote: 'Finally, a way to show all my certifications in one place without being tied to a specific organization. My clients can verify my credentials instantly.' },
    { initials: 'MS', name: 'Maria S.', role: 'CPR & First Aid Trainer', quote: 'The passcode protection feature gives me control over who sees my certifications. And the email feature is perfect for when someone needs a copy.' },
    { initials: 'RK', name: 'Robert K.', role: 'Safety Consultant', quote: 'Clean, professional, and easy to use. I organized all my certifications into categories and share one link with all my clients.' },
  ];
  return (
    <section className="py-20 md:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="eyebrow mb-3" style={{ color: '#d97706' }}>Testimonials</div>
          <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-4">Trusted by professionals</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div key={i} className="bg-white rounded-xl p-6 shadow-md border-l-4 border-gold">
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <span key={j} className="text-gold-500" style={{ color: '#f59e0b' }}>&#9733;</span>
                ))}
              </div>
              <p className="text-text-body italic mb-6 text-sm leading-relaxed" style={{ fontFamily: 'var(--font-secondary)' }}>"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-navy flex items-center justify-center text-white font-bold text-sm">
                  {t.initials}
                </div>
                <div>
                  <div className="font-semibold text-text-dark text-sm">{t.name}</div>
                  <div className="text-xs text-text-muted">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQ({ openFaq, setOpenFaq }: { openFaq: number | null; setOpenFaq: (v: number | null) => void }) {
  const faqs = [
    { q: 'Do I need to be part of an organization to use Certification Tracker?', a: 'No. Certification Tracker is designed for independent professionals. Your certifications belong to you and are listed on your personal profile, not tied to any organization.' },
    { q: 'What is the difference between the Free and Professional plans?', a: 'The Free plan includes 2 preset categories (Personal and Professional) and up to 5 certifications. The Professional plan at $9.99/year gives you up to 10 custom categories and unlimited certifications.' },
    { q: 'Can people download my certifications from my public page?', a: 'No. Right-click and similar download functions are disabled on public pages. Visitors can view your certifications but cannot download them. You can email certifications directly to anyone who needs a copy using the Email Certification feature.' },
    { q: 'Can I protect my page with a passcode?', a: 'Yes. You can choose to make your page publicly accessible or require a passcode. When passcode-protected, visitors must enter the passcode before they can view your certifications.' },
    { q: 'What file types can I upload for my certifications?', a: 'You can upload photos (front and back) of your certification cards and a PDF document for each certification. The photos are displayed on your public page, and the PDF can be emailed to requestors.' },
    { q: 'How does the email certification feature work?', a: 'From your admin area, you can enter a recipient\'s email address and first name, select which certifications to send, and the system generates a PDF with one certification per page and emails it to the recipient.' },
  ];
  return (
    <section id="faq" className="py-20 md:py-28 bg-bg-light">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="eyebrow mb-3" style={{ color: '#d97706' }}>FAQ</div>
          <h2 className="text-3xl md:text-5xl font-bold text-text-primary mb-4">Frequently asked questions</h2>
        </div>

        <div className="space-y-3">
          {faqs.map((f, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <button
                className="w-full px-6 py-5 flex items-center justify-between text-left font-semibold text-text-dark"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                <span className="text-base">{f.q}</span>
                <ChevronDown className={`w-5 h-5 text-gold flex-shrink-0 ml-4 transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === i && (
                <div className="px-6 pb-5 text-text-body text-sm leading-relaxed animate-fade-in" style={{ fontFamily: 'var(--font-secondary)' }}>
                  {f.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection({ onSignup }: { onSignup: () => void }) {
  return (
    <section className="hero-gradient py-20 md:py-28 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -bottom-1/4 -left-10 w-[500px] h-[500px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(232,152,9,0.1) 0%, transparent 70%)' }} />
      </div>
      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">Ready to showcase your credentials?</h2>
        <p className="text-lg text-white/80 mb-8" style={{ fontFamily: 'var(--font-secondary)' }}>
          Join professionals who trust Certification Tracker to manage and share their qualifications.
        </p>
        <Link to="/signup" className="btn-primary text-base">
          Create Your Free Account <ArrowRight className="w-5 h-5" />
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-navy-deep text-white/60 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-gold" />
            <span className="text-white font-black text-lg">Certification<span className="text-gold">Tracker</span></span>
          </div>
          <div className="text-sm">
            &copy; {new Date().getFullYear()} T.O.L.R. LLC. All rights reserved.
          </div>
          <div className="flex gap-6 text-sm">
            <a href="#features" className="nav-link">Features</a>
            <a href="#pricing" className="nav-link">Pricing</a>
            <a href="#faq" className="nav-link">FAQ</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function SignupModal({ onClose }: { onClose: () => void }) {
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
      onClose();
      navigate('/signin');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.7)' }}>
      <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl animate-scale-in max-h-[90vh] overflow-y-auto scrollbar-thin">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-text-primary">Create Your Account</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Full Name</label>
            <input className="form-input" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Jane Doe" />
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
              />
            </div>
            {slugAvailable === true && slug && <p className="form-hint text-success" style={{ color: '#16a34a' }}>Available</p>}
            {slugAvailable === false && slug && <p className="form-hint" style={{ color: '#b91c1c' }}>Already taken</p>}
          </div>
          <div>
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="jane@example.com" />
          </div>
          <div>
            <label className="form-label">Password</label>
            <input type="password" className="form-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 6 characters" />
          </div>
          {error && <div className="text-sm text-error bg-red-50 rounded-lg p-3" style={{ color: '#b91c1c', background: '#fef2f2' }}>{error}</div>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Creating...' : 'Create Account'}
          </button>
          <p className="text-xs text-text-muted text-center">
            You'll start with the Free plan. Upgrade anytime for $9.99/year.
          </p>
        </form>
      </div>
    </div>
  );
}
