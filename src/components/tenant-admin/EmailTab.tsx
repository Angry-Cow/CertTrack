import { useState, useEffect, useCallback } from 'react';
import { Mail, Send, Check, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Tenant, Category, Certification } from '@/types';

interface CertWithCats extends Certification {
  categories?: Category[];
}

export default function EmailTab({ tenant }: { tenant: Tenant }) {
  const [certs, setCerts] = useState<CertWithCats[]>([]);
  const [loading, setLoading] = useState(true);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [selectedCerts, setSelectedCerts] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const loadCerts = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('certifications')
      .select('*')
      .eq('tenant_id', tenant.id)
      .order('sort_order');
    if (queryError) setError(queryError.message);
    else setCerts(data || []);
    setLoading(false);
  }, [tenant.id]);

  useEffect(() => { loadCerts(); }, [loadCerts]);

  const handleSend = async () => {
    setError('');
    setSent(false);
    if (!recipientEmail.trim() || !recipientName.trim()) {
      setError('Recipient email and first name are required');
      return;
    }
    if (selectedCerts.length === 0) {
      setError('Select at least one certification to send');
      return;
    }
    setSending(true);

    try {
      // Call the edge function to email certifications
      const { VITE_SUPABASE_URL } = import.meta.env;
      const response = await fetch(`${VITE_SUPABASE_URL}/functions/v1/send-certifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        },
        body: JSON.stringify({
          recipientEmail: recipientEmail.trim(),
          recipientName: recipientName.trim(),
          certIds: selectedCerts,
          tenantId: tenant.id,
          tenantName: tenant.full_name,
          tenantSlug: tenant.slug,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${response.status})`);
      }

      setSent(true);
      setRecipientEmail('');
      setRecipientName('');
      setSelectedCerts([]);
      setTimeout(() => setSent(false), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send email');
    } finally {
      setSending(false);
    }
  };

  const toggleCert = (id: string) => {
    if (selectedCerts.includes(id)) {
      setSelectedCerts(selectedCerts.filter(c => c !== id));
    } else {
      setSelectedCerts([...selectedCerts, id]);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl p-4 text-sm" style={{ color: '#b91c1c', background: '#fef2f2' }}>
          {error}
        </div>
      )}
      {sent && (
        <div className="rounded-xl p-4 text-sm flex items-center gap-2" style={{ color: '#16a34a', background: '#f0fdf4' }}>
          <Check className="w-5 h-5" /> Certifications sent successfully!
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Mail className="w-5 h-5 text-navy" />
          <h2 className="text-lg font-bold text-text-primary">Email Certifications</h2>
        </div>
        <p className="text-sm text-text-muted mb-6" style={{ fontFamily: 'var(--font-secondary)' }}>
          Send selected certifications as a PDF document to a recipient's email. Each certification
          appears on its own page. Certifications with both front and back images are combined on a single page.
        </p>

        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="form-label">Recipient Email <span style={{ color: '#b91c1c' }}>*</span></label>
            <input
              type="email"
              className="form-input"
              value={recipientEmail}
              onChange={e => setRecipientEmail(e.target.value)}
              placeholder="recipient@example.com"
            />
          </div>
          <div>
            <label className="form-label">Recipient First Name <span style={{ color: '#b91c1c' }}>*</span></label>
            <input
              className="form-input"
              value={recipientName}
              onChange={e => setRecipientName(e.target.value)}
              placeholder="John"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="form-label">Select Certifications to Send</label>
          {loading ? (
            <div className="text-center py-8 text-text-muted text-sm">Loading certifications...</div>
          ) : certs.length === 0 ? (
            <div className="text-center py-8 text-text-muted text-sm">
              No certifications available. Add certifications first.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto scrollbar-thin">
              {certs.map(cert => (
                <label
                  key={cert.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    selectedCerts.includes(cert.id)
                      ? 'border-gold bg-amber-50'
                      : 'border-gray-200 bg-white hover:bg-bg-soft'
                  }`}
                  style={selectedCerts.includes(cert.id) ? { borderColor: '#e89809', background: '#fffbeb' } : {}}
                >
                  <input
                    type="checkbox"
                    checked={selectedCerts.includes(cert.id)}
                    onChange={() => toggleCert(cert.id)}
                    className="w-5 h-5 rounded accent-gold"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-text-dark text-sm truncate">{cert.name}</div>
                    {cert.description && (
                      <div className="text-xs text-text-muted truncate">{cert.description}</div>
                    )}
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 bg-sky-light rounded-xl mb-6" style={{ background: '#e0f2fe' }}>
          <div className="text-xs font-semibold text-navy mb-1">Email Preview:</div>
          <div className="text-sm text-text-body" style={{ fontFamily: 'var(--font-secondary)' }}>
            Attention {recipientName || '<recipient name>'},<br />
            Please find attached the certification(s) requested from{' '}
            <strong>{tenant.full_name || '<your name>'}</strong> on{' '}
            {new Date().toLocaleDateString()}.
          </div>
        </div>

        <button
          onClick={handleSend}
          disabled={sending || certs.length === 0}
          className="btn-primary"
        >
          {sending ? 'Sending...' : 'Send Certifications'} <Send className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-text-dark mb-2">How it works</h3>
        <ul className="space-y-2 text-sm text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
            Enter the recipient's email address and first name
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
            Select the certifications you want to send using the checkboxes
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
            The system generates a PDF with one certification per page
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
            Certifications with front and back photos are combined on one page
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
            The email is sent through the system with the PDF attached
          </li>
        </ul>
      </div>
    </div>
  );
}
