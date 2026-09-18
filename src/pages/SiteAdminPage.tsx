import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Users, CreditCard, Search, ExternalLink,
  LogOut, ChevronRight, DollarSign, TrendingUp,
  UserCheck, UserX, UserPlus, Settings, LayoutDashboard,
  Lock, Check, AlertCircle, Loader2, KeyRound,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Tenant, SiteSettings } from '@/types';

type AdminTab = 'dashboard' | 'create-tenant' | 'settings';

export default function SiteAdminPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  return (
    <div className="min-h-screen bg-bg-light">
      <header className="bg-navy sticky top-0 z-30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <ShieldCheck className="w-7 h-7 text-gold" />
              <span className="text-white font-black text-lg">Cert<span className="text-gold">Tracker</span></span>
            </Link>
            <span className="badge badge-gold ml-2">Admin</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-white/60 text-sm hidden sm:block">{user?.email}</span>
            <button
              onClick={async () => { await signOut(); navigate('/'); }}
              className="text-white/60 hover:text-gold transition-colors text-sm flex items-center gap-1"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        {/* Tab bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1">
            <TabButton icon={LayoutDashboard} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
            <TabButton icon={UserPlus} label="Create Tenant" active={activeTab === 'create-tenant'} onClick={() => setActiveTab('create-tenant')} />
            <TabButton icon={Settings} label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && <DashboardTab />}
        {activeTab === 'create-tenant' && <CreateTenantTab onCreated={() => setActiveTab('dashboard')} />}
        {activeTab === 'settings' && <SettingsTab />}
      </div>
    </div>
  );
}

function TabButton({ icon: Icon, label, active, onClick }: { icon: typeof Users; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
        active ? 'border-gold text-gold' : 'border-transparent text-white/60 hover:text-white'
      }`}
    >
      <Icon className="w-4 h-4" /> {label}
    </button>
  );
}

// ============ DASHBOARD TAB ============
function DashboardTab() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'free' | 'paid' | 'active' | 'inactive' | 'grandfathered'>('all');
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);

  const loadTenants = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('tenants').select('*').order('created_at', { ascending: false });
    setTenants(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { loadTenants(); }, [loadTenants]);

  const filtered = tenants.filter(t => {
    if (filter === 'free' && t.plan !== 'free') return false;
    if (filter === 'paid' && t.plan !== 'paid') return false;
    if (filter === 'active' && !t.is_active) return false;
    if (filter === 'inactive' && t.is_active) return false;
    if (filter === 'grandfathered' && !t.is_grandfathered) return false;
    if (search) {
      const s = search.toLowerCase();
      return t.slug.toLowerCase().includes(s) || t.full_name.toLowerCase().includes(s) || (t.company || '').toLowerCase().includes(s);
    }
    return true;
  });

  const stats = {
    total: tenants.length,
    paid: tenants.filter(t => t.plan === 'paid').length,
    free: tenants.filter(t => t.plan === 'free').length,
    active: tenants.filter(t => t.is_active).length,
    grandfathered: tenants.filter(t => t.is_grandfathered).length,
    revenue: tenants.filter(t => t.plan === 'paid' && !t.is_grandfathered).length * 9.99,
  };

  const handleToggleActive = async (tenant: Tenant) => {
    await supabase.from('tenants').update({ is_active: !tenant.is_active }).eq('id', tenant.id);
    await loadTenants();
    setSelectedTenant(null);
  };

  const handleUpgradePlan = async (tenant: Tenant) => {
    await supabase.from('tenants').update({
      plan: 'paid', max_categories: 10, max_certifications: 999999,
      subscription_status: 'active',
      subscription_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    }).eq('id', tenant.id);
    await loadTenants();
    setSelectedTenant(null);
  };

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary mb-1">Site Administration</h1>
        <p className="text-sm text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
          Manage tenants, payments, and account status.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Users} label="Total Tenants" value={stats.total} color="#093057" />
        <StatCard icon={CreditCard} label="Paid Plans" value={stats.paid} color="#e89809" />
        <StatCard icon={TrendingUp} label="Billable Revenue" value={`$${stats.revenue.toFixed(2)}/yr`} color="#16a34a" />
        <StatCard icon={UserCheck} label="Active Accounts" value={stats.active} color="#093057" />
      </div>

      {stats.grandfathered > 0 && (
        <div className="mb-6 p-4 rounded-xl flex items-center gap-3" style={{ background: '#fffbeb', border: '1px solid #fde68a' }}>
          <AlertCircle className="w-5 h-5 flex-shrink-0" style={{ color: '#d97706' }} />
          <div className="text-sm" style={{ color: '#92400e' }}>
            <strong>{stats.grandfathered}</strong> tenant{stats.grandfathered !== 1 ? 's' : ''} grandfathered as free for life.
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-subtle" />
            <input className="form-input pl-10" placeholder="Search by name, slug, or company..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input sm:w-48" value={filter} onChange={e => setFilter(e.target.value as typeof filter)}>
            <option value="all">All Tenants</option>
            <option value="free">Free Plan</option>
            <option value="paid">Paid Plan</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="grandfathered">Grandfathered</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-text-muted text-sm">Loading tenants...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-text-muted text-sm">No tenants found.</div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full">
              <thead className="bg-bg-soft border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider hidden md:table-cell">Slug</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Plan</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider hidden sm:table-cell">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider hidden lg:table-cell">Joined</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(t => (
                  <tr key={t.id} className="hover:bg-bg-soft transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-text-dark text-sm">{t.full_name || '(no name)'}</div>
                      {t.company && <div className="text-xs text-text-muted">{t.company}</div>}
                      {t.is_grandfathered && <span className="badge badge-amber mt-1">Grandfathered</span>}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell"><span className="text-sm text-text-muted">/{t.slug}</span></td>
                    <td className="px-4 py-3"><span className={`badge ${t.plan === 'paid' ? 'badge-gold' : 'badge-muted'}`}>{t.plan === 'paid' ? 'Pro' : 'Free'}</span></td>
                    <td className="px-4 py-3 hidden sm:table-cell"><span className={`badge ${t.is_active ? 'badge-success' : 'badge-error'}`}>{t.is_active ? 'Active' : 'Inactive'}</span></td>
                    <td className="px-4 py-3 hidden lg:table-cell"><span className="text-sm text-text-muted">{new Date(t.created_at).toLocaleDateString()}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <a href={`/${t.slug}`} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg text-text-muted hover:text-navy hover:bg-bg-soft transition-colors" title="View public page">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button onClick={() => setSelectedTenant(t)} className="p-2 rounded-lg text-text-muted hover:text-navy hover:bg-bg-soft transition-colors" title="Manage">
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedTenant && (
        <TenantDetailModal tenant={selectedTenant} onClose={() => setSelectedTenant(null)} onToggleActive={() => handleToggleActive(selectedTenant)} onUpgrade={() => handleUpgradePlan(selectedTenant)} />
      )}
    </>
  );
}

// ============ CREATE TENANT TAB ============
function CreateTenantTab({ onCreated }: { onCreated: () => void }) {
  const { user } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [slug, setSlug] = useState('');
  const [plan, setPlan] = useState<'free' | 'paid'>('free');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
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
    setSuccess('');
    if (!fullName.trim() || !email.trim() || !password.trim() || !slug.trim()) {
      setError('All fields are required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      const { VITE_SUPABASE_URL } = import.meta.env;
      const session = await supabase.auth.getSession();
      const response = await fetch(`${VITE_SUPABASE_URL}/functions/v1/admin-create-tenant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.data.session?.access_token}`,
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          slug: slug.toLowerCase(),
          plan,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`);
      setSuccess(`Tenant created! ${fullName} can sign in at /signin with ${email}`);
      setFullName(''); setEmail(''); setPassword(''); setSlug(''); setPlan('free');
      setSlugAvailable(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create tenant');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary mb-1">Create New Tenant</h1>
        <p className="text-sm text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
          Create a new tenant account. They can sign in immediately with the email and password you set.
        </p>
      </div>

      <div className="max-w-xl">
        {error && <div className="rounded-xl p-4 text-sm mb-4" style={{ color: '#b91c1c', background: '#fef2f2' }}>{error}</div>}
        {success && (
          <div className="rounded-xl p-4 text-sm mb-4 flex items-center gap-2" style={{ color: '#16a34a', background: '#f0fdf4' }}>
            <Check className="w-5 h-5" /> {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <div>
            <label className="form-label">Full Name <span style={{ color: '#b91c1c' }}>*</span></label>
            <input className="form-input" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Jane Doe" />
          </div>
          <div>
            <label className="form-label">Email <span style={{ color: '#b91c1c' }}>*</span></label>
            <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="jane@example.com" />
          </div>
          <div>
            <label className="form-label">Password <span style={{ color: '#b91c1c' }}>*</span></label>
            <input type="text" className="form-input" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 6 characters" />
            <p className="form-hint">You can set any password. The tenant can change it later from their admin area.</p>
          </div>
          <div>
            <label className="form-label">Profile URL Slug <span style={{ color: '#b91c1c' }}>*</span></label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-text-muted whitespace-nowrap">/</span>
              <input className="form-input" value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} placeholder="jane-doe" />
            </div>
            {slugAvailable === true && slug && <p className="form-hint" style={{ color: '#16a34a' }}>Available</p>}
            {slugAvailable === false && slug && <p className="form-hint" style={{ color: '#b91c1c' }}>Already taken</p>}
          </div>
          <div>
            <label className="form-label">Plan</label>
            <div className="flex gap-3">
              <label className={`flex-1 p-4 rounded-xl border cursor-pointer transition-all ${plan === 'free' ? 'border-gold bg-amber-50' : 'border-gray-200'}`} style={plan === 'free' ? { borderColor: '#e89809', background: '#fffbeb' } : {}}>
                <input type="radio" name="plan" value="free" checked={plan === 'free'} onChange={() => setPlan('free')} className="hidden" />
                <div className="font-semibold text-text-dark">Free</div>
                <div className="text-xs text-text-muted mt-1">2 categories, 5 certifications</div>
              </label>
              <label className={`flex-1 p-4 rounded-xl border cursor-pointer transition-all ${plan === 'paid' ? 'border-gold bg-amber-50' : 'border-gray-200'}`} style={plan === 'paid' ? { borderColor: '#e89809', background: '#fffbeb' } : {}}>
                <input type="radio" name="plan" value="paid" checked={plan === 'paid'} onChange={() => setPlan('paid')} className="hidden" />
                <div className="font-semibold text-text-dark">Professional</div>
                <div className="text-xs text-text-muted mt-1">10 categories, unlimited certs</div>
              </label>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : <><UserPlus className="w-4 h-4" /> Create Tenant</>}
          </button>
        </form>
      </div>
    </>
  );
}

// ============ SETTINGS TAB ============
function SettingsTab() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    supabase.rpc('get_site_settings').then(({ data }) => {
      if (data && data.length > 0) {
        setSettings({ payments_enabled: data[0].payments_enabled, payments_enabled_at: data[0].payments_enabled_at });
      }
      setLoading(false);
    });
  }, []);

  const handleTogglePayments = async () => {
    if (!settings) return;
    setToggling(true);
    setError('');
    setMessage('');
    try {
      const { error: rpcError } = await supabase.rpc('toggle_payments', { enabled: !settings.payments_enabled });
      if (rpcError) throw new Error(rpcError.message);
      const newEnabled = !settings.payments_enabled;
      setSettings({
        payments_enabled: newEnabled,
        payments_enabled_at: newEnabled ? new Date().toISOString() : null,
      });
      if (newEnabled) {
        setMessage('Payments are now ON. All existing tenants have been grandfathered as free for life. New paid accounts will be billed $9.99/year.');
      } else {
        setMessage('Payments are now OFF. No new billing will occur.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle payments');
    } finally {
      setToggling(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('All fields are required');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }
    setChangingPassword(true);
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    setChangingPassword(false);
    if (updateError) {
      setPasswordError(updateError.message);
    } else {
      setPasswordSuccess('Password changed successfully.');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(''), 5000);
    }
  };

  if (loading) {
    return <div className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gold" /></div>;
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary mb-1">Settings</h1>
        <p className="text-sm text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
          Manage global application settings and your admin account.
        </p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Payments Toggle */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="w-5 h-5 text-navy" />
            <h2 className="text-lg font-bold text-text-primary">Payment Settings</h2>
          </div>

          {error && <div className="rounded-xl p-3 text-sm mb-4" style={{ color: '#b91c1c', background: '#fef2f2' }}>{error}</div>}
          {message && <div className="rounded-xl p-3 text-sm mb-4 flex items-start gap-2" style={{ color: '#16a34a', background: '#f0fdf4' }}>
            <Check className="w-5 h-5 flex-shrink-0 mt-0.5" /> {message}
          </div>}

          <div className="p-4 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-text-dark flex items-center gap-2">
                  {settings?.payments_enabled ? <><Lock className="w-4 h-4 text-success" style={{ color: '#16a34a' }} /> Payments Enabled</> : <><Lock className="w-4 h-4 text-text-muted" /> Payments Disabled</>}
                </div>
                <p className="text-sm text-text-muted mt-1" style={{ fontFamily: 'var(--font-secondary)' }}>
                  {settings?.payments_enabled
                    ? `Enabled on ${settings.payments_enabled_at ? new Date(settings.payments_enabled_at).toLocaleDateString() : ''}. Tenants created before this date are free for life. New paid accounts are billed $9.99/year.`
                    : 'All accounts are free. No billing occurs. When you turn this on, all existing tenants will be grandfathered as free for life, and only new paid accounts will be billed.'}
                </p>
              </div>
              <button
                onClick={handleTogglePayments}
                disabled={toggling}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors flex-shrink-0 ml-4 ${settings?.payments_enabled ? 'bg-gold' : 'bg-gray-300'}`}
                style={settings?.payments_enabled ? { background: '#e89809' } : {}}
              >
                <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${settings?.payments_enabled ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>

          {settings?.payments_enabled && (
            <div className="mt-3 p-3 rounded-xl flex items-start gap-2" style={{ background: '#fffbeb', border: '1px solid #fde68a' }}>
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#d97706' }} />
              <p className="text-xs" style={{ color: '#92400e' }}>
                Turning payments OFF will stop new billing but will not refund existing paid accounts. Turning it back ON will grandfather all current tenants again.
              </p>
            </div>
          )}
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-5 h-5 text-navy" />
            <h2 className="text-lg font-bold text-text-primary">Change Admin Password</h2>
          </div>

          {passwordError && <div className="rounded-xl p-3 text-sm mb-4" style={{ color: '#b91c1c', background: '#fef2f2' }}>{passwordError}</div>}
          {passwordSuccess && <div className="rounded-xl p-3 text-sm mb-4 flex items-center gap-2" style={{ color: '#16a34a', background: '#f0fdf4' }}>
            <Check className="w-4 h-4" /> {passwordSuccess}
          </div>}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="form-label">New Password <span style={{ color: '#b91c1c' }}>*</span></label>
              <input type="password" className="form-input" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min. 6 characters" />
            </div>
            <div>
              <label className="form-label">Confirm New Password <span style={{ color: '#b91c1c' }}>*</span></label>
              <input type="password" className="form-input" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" />
            </div>
            <button type="submit" disabled={changingPassword} className="btn-primary">
              {changingPassword ? <><Loader2 className="w-4 h-4 animate-spin" /> Updating...</> : <><KeyRound className="w-4 h-4" /> Change Password</>}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

// ============ SHARED COMPONENTS ============
function StatCard({ icon: Icon, label, value, color }: { icon: typeof Users; label: string; value: string | number; color: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-2">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
      </div>
      <div className="text-2xl font-black text-text-primary">{value}</div>
      <div className="text-xs text-text-muted mt-1">{label}</div>
    </div>
  );
}

function TenantDetailModal({ tenant, onClose, onToggleActive, onUpgrade }: {
  tenant: Tenant; onClose: () => void; onToggleActive: () => void; onUpgrade: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.7)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto scrollbar-thin animate-scale-in">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">Manage Tenant</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">&times;</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-bg-soft border border-gray-200 flex items-center justify-center overflow-hidden">
              {tenant.photo_path ? <img src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/certifications/${tenant.photo_path}`} alt="" className="w-full h-full object-cover" /> : <Users className="w-8 h-8 text-text-subtle" />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-text-dark">{tenant.full_name || '(no name)'}</h3>
              <p className="text-sm text-text-muted">/{tenant.slug}</p>
              {tenant.is_grandfathered && <span className="badge badge-amber mt-1">Grandfathered (Free for life)</span>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InfoRow label="Plan" value={tenant.plan === 'paid' ? 'Professional' : 'Free'} />
            <InfoRow label="Status" value={tenant.is_active ? 'Active' : 'Inactive'} />
            <InfoRow label="Categories" value={`${tenant.max_categories} max`} />
            <InfoRow label="Certifications" value={tenant.max_certifications >= 999999 ? 'Unlimited' : `${tenant.max_certifications} max`} />
            <InfoRow label="Joined" value={new Date(tenant.created_at).toLocaleDateString()} />
            <InfoRow label="Grandfathered" value={tenant.is_grandfathered ? 'Yes' : 'No'} />
          </div>
          {tenant.plan === 'paid' && tenant.subscription_expires_at && <InfoRow label="Subscription Expires" value={new Date(tenant.subscription_expires_at).toLocaleDateString()} />}
          {tenant.title && <InfoRow label="Title" value={tenant.title} />}
          {tenant.company && <InfoRow label="Company" value={tenant.company} />}
          {tenant.bio && <InfoRow label="Bio" value={tenant.bio} />}
        </div>
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 space-y-2">
          {tenant.plan === 'free' && <button onClick={onUpgrade} className="btn-primary w-full text-sm"><DollarSign className="w-4 h-4" /> Upgrade to Professional</button>}
          <button onClick={onToggleActive} className="btn-secondary w-full text-sm">
            {tenant.is_active ? <><UserX className="w-4 h-4" /> Deactivate Account</> : <><UserCheck className="w-4 h-4" /> Activate Account</>}
          </button>
          <a href={`/${tenant.slug}`} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full text-sm justify-center"><ExternalLink className="w-4 h-4" /> View Public Page</a>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 bg-bg-soft rounded-lg">
      <div className="text-xs text-text-muted uppercase tracking-wider">{label}</div>
      <div className="text-sm font-semibold text-text-dark mt-1">{value}</div>
    </div>
  );
}
