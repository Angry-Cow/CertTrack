import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Lock, ArrowLeft, Plus, ZoomIn, X, Mail,
  Check, Send, ChevronRight, Building2, Calendar, Award,
} from 'lucide-react';
import { supabase, getStorageUrl } from '@/lib/supabase';
import type { PublicTenant, PublicCertification } from '@/types';

export default function TenantPublicPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [tenant, setTenant] = useState<PublicTenant | null>(null);
  const [certs, setCerts] = useState<PublicCertification[]>([]);
  const [loading, setLoading] = useState(true);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeEntered, setPasscodeEntered] = useState(false);
  const [passcodeError, setPasscodeError] = useState('');
  const [view, setView] = useState<'landing' | 'certs'>('landing');
  const [selectedCert, setSelectedCert] = useState<PublicCertification | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedCerts, setSelectedCerts] = useState<string[]>([]);
  const [emailModal, setEmailModal] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ success: boolean; message: string } | null>(null);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!slug) return;
      const { data: tenantData } = await supabase.rpc('get_public_tenant', { tenant_slug: slug });
      if (tenantData && tenantData.length > 0) {
        setTenant(tenantData[0] as PublicTenant);
        if (!tenantData[0].is_passcode_protected) {
          setPasscodeEntered(true);
        }
      }
      setLoading(false);
    }
    load();
  }, [slug]);

  const loadCerts = useCallback(async () => {
    if (!slug) return;
    const { data } = await supabase.rpc('get_public_certifications', {
      tenant_slug: slug,
      input_passcode: passcodeEntered ? passcodeInput : null,
    });
    setCerts((data || []) as PublicCertification[]);
  }, [slug, passcodeEntered, passcodeInput]);

  useEffect(() => {
    if (passcodeEntered && tenant) {
      loadCerts();
    }
  }, [passcodeEntered, tenant, loadCerts]);

  // Group certifications by category
  const groupedCerts = useMemo(() => {
    const groups = new Map<string, { name: string; sort: number; certs: PublicCertification[] }>();
    certs.forEach(c => {
      const key = c.category_id;
      if (!groups.has(key)) {
        groups.set(key, { name: c.category_name, sort: c.category_sort, certs: [] });
      }
      groups.get(key)!.certs.push(c);
    });
    return Array.from(groups.values()).sort((a, b) => a.sort - b.sort);
  }, [certs]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    const { data } = await supabase.rpc('verify_passcode', {
      tenant_slug: slug,
      input_passcode: passcodeInput,
    });
    if (data) {
      setPasscodeError('');
      setPasscodeEntered(true);
    } else {
      setPasscodeError('Incorrect passcode. Please try again.');
    }
  };

  const toggleCert = (id: string) => {
    if (selectedCerts.includes(id)) {
      setSelectedCerts(selectedCerts.filter(c => c !== id));
    } else {
      setSelectedCerts([...selectedCerts, id]);
    }
  };

  const handleSendEmail = async () => {
    if (!recipientEmail.trim() || selectedCerts.length === 0) return;
    setSending(true);
    setSendResult(null);
    try {
      const { VITE_SUPABASE_URL } = import.meta.env;
      const response = await fetch(`${VITE_SUPABASE_URL}/functions/v1/send-certifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        },
        body: JSON.stringify({
          recipientEmail: recipientEmail.trim(),
          recipientName: 'Visitor',
          certIds: selectedCerts,
          tenantId: tenant?.id,
          tenantName: tenant?.full_name,
          tenantSlug: slug,
        }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${response.status})`);
      }
      setSendResult({ success: true, message: 'Certifications sent successfully!' });
      setRecipientEmail('');
      setSelectedCerts([]);
      setSelectMode(false);
      setTimeout(() => { setEmailModal(false); setSendResult(null); }, 3000);
    } catch (err) {
      setSendResult({ success: false, message: err instanceof Error ? err.message : 'Failed to send' });
    } finally {
      setSending(false);
    }
  };

  // Disable right-click and text selection on the cert viewing area
  const preventContext = (e: React.MouseEvent) => e.preventDefault();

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
        <div className="text-center max-w-md p-8">
          <ShieldCheck className="w-12 h-12 text-text-subtle mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-text-primary mb-2">Profile Not Found</h1>
          <p className="text-text-muted mb-6" style={{ fontFamily: 'var(--font-secondary)' }}>
            The profile you're looking for doesn't exist or has been deactivated.
          </p>
          <a href="/" className="btn-primary">Back to Home</a>
        </div>
      </div>
    );
  }

  // LANDING VIEW: shows profile info + passcode/enter button
  if (view === 'landing') {
    return (
      <div className="min-h-screen bg-bg-light">
        {/* Header */}
        <div className="hero-gradient py-12 md:py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="text-white/60 text-sm font-semibold tracking-widest uppercase mb-6">
              Certification Tracker
            </div>

            <div className="flex flex-col items-center gap-4">
              {tenant.logo_path && (
                <img src={getStorageUrl(tenant.logo_path)} alt="Logo" className="w-16 h-16 rounded-xl object-contain bg-white/10 p-2" />
              )}
              {tenant.photo_path && (
                <img src={getStorageUrl(tenant.photo_path)} alt={tenant.full_name} className="w-28 h-28 rounded-full object-cover border-4 border-gold/30" />
              )}
              <div>
                <h1 className="text-3xl md:text-4xl font-black text-white">{tenant.full_name || 'Professional'}</h1>
                {tenant.title && <p className="text-lg text-gold-400 mt-1" style={{ color: '#fbbf24' }}>{tenant.title}</p>}
                {tenant.company && <p className="text-white/60 mt-1" style={{ fontFamily: 'var(--font-secondary)' }}>{tenant.company}</p>}
              </div>
              {tenant.bio && (
                <p className="text-white/70 max-w-xl mt-2" style={{ fontFamily: 'var(--font-secondary)' }}>
                  {tenant.bio}
                </p>
              )}
            </div>

            <div className="mt-8">
              {!passcodeEntered && tenant.is_passcode_protected ? (
                <form onSubmit={handlePasscodeSubmit} className="max-w-sm mx-auto">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="password"
                      className="form-input flex-1"
                      value={passcodeInput}
                      onChange={e => setPasscodeInput(e.target.value)}
                      placeholder="Enter passcode"
                    />
                    <button type="submit" className="btn-primary whitespace-nowrap">
                      <Lock className="w-4 h-4" /> Enter Passcode
                    </button>
                  </div>
                  {passcodeError && <p className="text-sm mt-2" style={{ color: '#fca5a5' }}>{passcodeError}</p>}
                </form>
              ) : (
                <button onClick={() => setView('certs')} className="btn-primary text-base">
                  View Certifications <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <footer className="bg-navy-deep py-6 text-center text-white/40 text-sm">
          Powered by Certification Tracker
        </footer>
      </div>
    );
  }

  // CERTIFICATIONS LIST VIEW
  return (
    <div className="min-h-screen bg-bg-light" onContextMenu={preventContext}>
      {/* Header */}
      <div className="bg-navy sticky top-0 z-20 shadow-lg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <button
            onClick={() => { setView('landing'); setSelectMode(false); setSelectedCerts([]); }}
            className="flex items-center gap-2 text-white/80 hover:text-gold transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="text-center">
            <h1 className="text-white font-bold text-lg">{tenant.full_name}</h1>
            {tenant.title && <p className="text-white/50 text-xs">{tenant.title}</p>}
          </div>
          <div className="w-20" />
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Select and Send toggle */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={selectMode}
              onChange={e => { setSelectMode(e.target.checked); setSelectedCerts([]); }}
              className="w-5 h-5 rounded accent-gold"
            />
            <span className="text-sm font-semibold text-text-dark">Select and Send</span>
          </label>

          {selectMode && selectedCerts.length > 0 && (
            <button onClick={() => setEmailModal(true)} className="btn-primary text-sm">
              <Mail className="w-4 h-4" /> Send {selectedCerts.length} Certification{selectedCerts.length > 1 ? 's' : ''}
            </button>
          )}
        </div>

        {/* Certifications by category */}
        {certs.length === 0 ? (
          <div className="text-center py-16">
            <Award className="w-12 h-12 text-text-subtle mx-auto mb-3" />
            <p className="text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>No certifications available.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {groupedCerts.map(group => (
              <div key={group.name}>
                <h2 className="text-xl font-bold text-navy mb-4 pb-2 border-b-2 border-gold/30">{group.name}</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.certs.map(cert => (
                    <div
                      key={cert.cert_id}
                      className={`bg-white rounded-2xl border overflow-hidden cursor-pointer transition-all ${
                        selectMode && selectedCerts.includes(cert.cert_id)
                          ? 'border-gold shadow-gold'
                          : 'border-gray-200 hover:shadow-lg hover:border-gold/30'
                      }`}
                      onClick={() => selectMode ? toggleCert(cert.cert_id) : setSelectedCert(cert)}
                    >
                      <div className="aspect-[3/2] bg-bg-soft relative overflow-hidden no-select no-context" onContextMenu={preventContext}>
                        {cert.photo_path ? (
                          <img src={getStorageUrl(cert.photo_path)} alt={cert.cert_name} className="w-full h-full object-cover" draggable={false} />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <Award className="w-10 h-10 text-text-subtle" />
                          </div>
                        )}
                        {selectMode && (
                          <div className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                            selectedCerts.includes(cert.cert_id) ? 'bg-gold text-navy' : 'bg-white/80 border-2 border-gray-300'
                          }`}>
                            {selectedCerts.includes(cert.cert_id) && <Check className="w-4 h-4" />}
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <h3 className="font-semibold text-text-dark text-sm truncate">{cert.cert_name}</h3>
                        {cert.issuer_name && (
                          <div className="flex items-center gap-1 text-xs text-text-muted mt-1">
                            <Building2 className="w-3 h-3" /> {cert.issuer_name}
                          </div>
                        )}
                        {cert.issue_date && (
                          <div className="flex items-center gap-1 text-xs text-text-muted mt-1">
                            <Calendar className="w-3 h-3" /> {new Date(cert.issue_date).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Certification Detail Modal */}
      {selectedCert && (
        <CertDetailModal cert={selectedCert} onClose={() => setSelectedCert(null)} onZoom={setZoomImage} />
      )}

      {/* Zoom Modal */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setZoomImage(null)}
          onContextMenu={preventContext}
        >
          <button className="absolute top-4 right-4 text-white/80 hover:text-white" onClick={() => setZoomImage(null)}>
            <X className="w-8 h-8" />
          </button>
          <img src={getStorageUrl(zoomImage)} alt="Enlarged" className="max-w-full max-h-full object-contain rounded-lg no-select" draggable={false} />
        </div>
      )}

      {/* Email Modal */}
      {emailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.7)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-text-primary">Send Certifications</h2>
              <button onClick={() => setEmailModal(false)} className="text-text-muted hover:text-text-primary">
                <X className="w-5 h-5" />
              </button>
            </div>
            {sendResult ? (
              <div className={`rounded-xl p-4 text-sm ${sendResult.success ? '' : ''}`} style={sendResult.success ? { color: '#16a34a', background: '#f0fdf4' } : { color: '#b91c1c', background: '#fef2f2' }}>
                {sendResult.message}
              </div>
            ) : (
              <>
                <p className="text-sm text-text-muted mb-4" style={{ fontFamily: 'var(--font-secondary)' }}>
                  {selectedCerts.length} certification{selectedCerts.length > 1 ? 's' : ''} will be combined into a PDF and emailed.
                </p>
                <div className="mb-4">
                  <label className="form-label">Recipient Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={recipientEmail}
                    onChange={e => setRecipientEmail(e.target.value)}
                    placeholder="recipient@example.com"
                  />
                </div>
                <button onClick={handleSendEmail} disabled={sending || !recipientEmail.trim()} className="btn-primary w-full">
                  {sending ? 'Sending...' : 'Send'} <Send className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CertDetailModal({
  cert, onClose, onZoom,
}: {
  cert: PublicCertification;
  onClose: () => void;
  onZoom: (path: string) => void;
}) {
  const preventContext = (e: React.MouseEvent) => e.preventDefault();
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(15,23,42,0.8)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin animate-scale-in"
        onClick={e => e.stopPropagation()}
        onContextMenu={preventContext}
      >
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">{cert.cert_name}</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 no-select no-context" onContextMenu={preventContext}>
          {/* Certification Photo Front */}
          {cert.photo_path && (
            <div className="mb-4">
              <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Certification</div>
              <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-bg-soft">
                <img
                  src={getStorageUrl(cert.photo_path)}
                  alt={cert.cert_name}
                  className="w-full object-contain max-h-[400px] no-select"
                  draggable={false}
                />
                <button
                  onClick={() => onZoom(cert.photo_path)}
                  className="absolute bottom-3 right-3 bg-navy/80 text-white rounded-full p-2 hover:bg-navy transition-colors"
                  title="Zoom in"
                >
                  <ZoomIn className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Certification Photo Back */}
          {cert.photo_back_path && (
            <div className="mb-4">
              <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Back</div>
              <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-bg-soft">
                <img
                  src={getStorageUrl(cert.photo_back_path)}
                  alt="Certification back"
                  className="w-full object-contain max-h-[400px] no-select"
                  draggable={false}
                />
                <button
                  onClick={() => onZoom(cert.photo_back_path)}
                  className="absolute bottom-3 right-3 bg-navy/80 text-white rounded-full p-2 hover:bg-navy transition-colors"
                >
                  <ZoomIn className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Details */}
          <div className="space-y-3">
            {cert.issuer_name && (
              <div className="flex items-center gap-2 text-sm">
                <Building2 className="w-4 h-4 text-text-muted" />
                <span className="text-text-muted">Issuer:</span>
                <span className="font-semibold text-text-dark">{cert.issuer_name}</span>
              </div>
            )}
            {cert.issue_date && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-text-muted" />
                <span className="text-text-muted">Issued:</span>
                <span className="font-semibold text-text-dark">{new Date(cert.issue_date).toLocaleDateString()}</span>
              </div>
            )}
            {cert.expiration_date && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-text-muted" />
                <span className="text-text-muted">Expires:</span>
                <span className="font-semibold text-text-dark">{new Date(cert.expiration_date).toLocaleDateString()}</span>
              </div>
            )}
            {cert.description && (
              <p className="text-sm text-text-body pt-2" style={{ fontFamily: 'var(--font-secondary)' }}>
                {cert.description}
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center gap-2 text-xs text-text-muted bg-bg-soft rounded-lg p-3">
            <Lock className="w-4 h-4 text-gold" />
            Certifications are view-only. To request a copy, use the Select and Send feature.
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4">
          <button onClick={onClose} className="btn-secondary w-full text-sm">
            <ArrowLeft className="w-4 h-4" /> Back to Certifications
          </button>
        </div>
      </div>
    </div>
  );
}
