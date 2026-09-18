import { Link, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  ShieldCheck, User, FolderTree, Award, Mail, LogOut,
  ExternalLink, Menu, X, ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import type { Tenant } from '@/types';
import AccountTab from '@/components/tenant-admin/AccountTab';
import CategoriesTab from '@/components/tenant-admin/CategoriesTab';
import CertificationsTab from '@/components/tenant-admin/CertificationsTab';
import EmailTab from '@/components/tenant-admin/EmailTab';

type Tab = 'account' | 'categories' | 'certifications' | 'email';

export default function TenantAdminPage() {
  const { slug } = useParams();
  const { user, tenant, loading, signOut, refreshTenant } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('account');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && tenant && slug && tenant.slug !== slug) {
      navigate(`/${tenant.slug}/admin`, { replace: true });
    }
  }, [tenant, slug, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-deep">
        <div className="w-12 h-12 border-4 border-gold/30 border-t-gold rounded-full animate-spin" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-light">
        <div className="text-center">
          <p className="text-text-muted mb-4">No tenant profile found for this account.</p>
          <Link to="/" className="btn-primary">Back to Home</Link>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof User }[] = [
    { id: 'account', label: 'Account Information', icon: User },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'certifications', label: 'Certifications', icon: Award },
    { id: 'email', label: 'Email Certification', icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-bg-light flex">
      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-navy-deep z-30 transform transition-transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6">
          <Link to="/" className="flex items-center gap-2 mb-8">
            <ShieldCheck className="w-7 h-7 text-gold" />
            <span className="text-white font-black text-lg">Cert<span className="text-gold">Tracker</span></span>
          </Link>

          <div className="mb-6 p-3 bg-white/5 rounded-xl">
            <div className="text-xs text-white/40 uppercase tracking-wider mb-1">Signed in as</div>
            <div className="text-white text-sm font-semibold truncate">{tenant.full_name || user?.email}</div>
            <div className="flex items-center gap-2 mt-2">
              <span className={`badge ${tenant.plan === 'paid' ? 'badge-gold' : 'badge-muted'}`}>
                {tenant.plan === 'paid' ? 'Professional' : 'Free'}
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-gold text-navy'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="mt-8 space-y-2">
            <a
              href={`/${tenant.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 text-sm text-white/60 hover:text-gold transition-colors"
            >
              <ExternalLink className="w-4 h-4" /> View Public Page
            </a>
            <button
              onClick={async () => { await signOut(); navigate('/'); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-white/60 hover:text-gold transition-colors"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main content */}
      <div className="flex-1 min-w-0">
        <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
          <div className="px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button className="lg:hidden text-text-muted" onClick={() => setSidebarOpen(!sidebarOpen)}>
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              <div>
                <h1 className="text-lg font-bold text-text-primary">
                  {tabs.find(t => t.id === activeTab)?.label}
                </h1>
                <div className="flex items-center gap-1 text-xs text-text-muted">
                  <span>{tenant.slug}</span>
                  <ChevronRight className="w-3 h-3" />
                  <span>admin</span>
                </div>
              </div>
            </div>
            <a
              href={`/${tenant.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-2 text-sm text-navy font-semibold hover:text-gold transition-colors"
            >
              <ExternalLink className="w-4 h-4" /> Public Page
            </a>
          </div>
        </header>

        <main className="p-4 sm:px-6 lg:px-8 py-6 max-w-5xl mx-auto">
          {activeTab === 'account' && <AccountTab tenant={tenant} onUpdate={refreshTenant} />}
          {activeTab === 'categories' && <CategoriesTab tenant={tenant} />}
          {activeTab === 'certifications' && <CertificationsTab tenant={tenant} />}
          {activeTab === 'email' && <EmailTab tenant={tenant} />}
        </main>
      </div>
    </div>
  );
}
