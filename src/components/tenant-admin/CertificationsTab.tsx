import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Trash2, Edit3, X, Upload, Award, Calendar, Building2,
  FileText, Image as ImageIcon, Eye, EyeOff, Save,
} from 'lucide-react';
import { supabase, CERT_BUCKET, getStorageUrl } from '@/lib/supabase';
import type { Tenant, Category, Issuer, Certification } from '@/types';

interface CertWithCats extends Certification {
  categories?: Category[];
}

export default function CertificationsTab({ tenant }: { tenant: Tenant }) {
  const [certs, setCerts] = useState<CertWithCats[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [issuers, setIssuers] = useState<Issuer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<CertWithCats | null>(null);
  const [showForm, setShowForm] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [certsRes, catsRes, issuersRes] = await Promise.all([
      supabase.from('certifications').select('*').eq('tenant_id', tenant.id).order('sort_order'),
      supabase.from('categories').select('*').eq('tenant_id', tenant.id).order('sort_order'),
      supabase.from('issuers').select('*').eq('tenant_id', tenant.id).order('name'),
    ]);

    if (certsRes.error) setError(certsRes.error.message);
    else {
      const certData = certsRes.data || [];
      // Load category associations
      const certIds = certData.map(c => c.id);
      if (certIds.length > 0) {
        const { data: joins } = await supabase
          .from('certification_categories')
          .select('certification_id, category_id')
          .in('certification_id', certIds);
        const joinMap = new Map<string, string[]>();
        (joins || []).forEach(j => {
          const arr = joinMap.get(j.certification_id) || [];
          arr.push(j.category_id);
          joinMap.set(j.certification_id, arr);
        });
        const catMap = new Map((catsRes.data || []).map(c => [c.id, c]));
        certData.forEach(c => {
          const catIds = joinMap.get(c.id) || [];
          c.categories = catIds.map(id => catMap.get(id)).filter(Boolean) as Category[];
        });
      }
      setCerts(certData);
    }
    setCategories(catsRes.data || []);
    setIssuers(issuersRes.data || []);
    setLoading(false);
  }, [tenant.id]);

  useEffect(() => { loadData(); }, [loadData]);

  const atLimit = certs.length >= tenant.max_certifications;

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this certification? This cannot be undone.')) return;
    const cert = certs.find(c => c.id === id);
    // Delete files from storage
    if (cert?.photo_path) await supabase.storage.from(CERT_BUCKET).remove([cert.photo_path]);
    if (cert?.photo_back_path) await supabase.storage.from(CERT_BUCKET).remove([cert.photo_back_path]);
    if (cert?.pdf_path) await supabase.storage.from(CERT_BUCKET).remove([cert.pdf_path]);
    const { error: deleteError } = await supabase.from('certifications').delete().eq('id', id);
    if (deleteError) setError(deleteError.message);
    else await loadData();
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl p-4 text-sm" style={{ color: '#b91c1c', background: '#fef2f2' }}>
          {error}
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <span className="text-sm text-text-muted">
            {certs.length} of {tenant.max_certifications} {tenant.plan === 'paid' ? '(unlimited)' : '(Free)'} certifications
          </span>
          {atLimit && tenant.plan === 'free' && (
            <span className="text-xs ml-2" style={{ color: '#d97706' }}>
              Limit reached. Upgrade for unlimited certifications.
            </span>
          )}
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          disabled={atLimit}
          className="btn-primary text-sm"
        >
          <Plus className="w-4 h-4" /> Add Certification
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-text-muted text-sm">Loading certifications...</div>
      ) : certs.length === 0 && !showForm ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <Award className="w-12 h-12 text-text-subtle mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-text-dark mb-1">No certifications yet</h3>
          <p className="text-sm text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
            Add your first certification to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {certs.map(cert => (
            <div key={cert.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-bg-soft border border-gray-200 flex-shrink-0 flex items-center justify-center">
                {cert.photo_path ? (
                  <img src={getStorageUrl(cert.photo_path)} alt={cert.name} className="w-full h-full object-cover" />
                ) : (
                  <Award className="w-6 h-6 text-text-subtle" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-text-dark truncate">{cert.name}</h3>
                <div className="flex items-center gap-3 text-xs text-text-muted mt-1 flex-wrap">
                  {cert.issuer_id && (
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3 h-3" />
                      {issuers.find(i => i.id === cert.issuer_id)?.name || 'Unknown'}
                    </span>
                  )}
                  {cert.issue_date && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(cert.issue_date).toLocaleDateString()}
                    </span>
                  )}
                  {cert.is_public ? (
                    <span className="flex items-center gap-1 text-success" style={{ color: '#16a34a' }}>
                      <Eye className="w-3 h-3" /> Public
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-text-muted">
                      <EyeOff className="w-3 h-3" /> Hidden
                    </span>
                  )}
                </div>
                {cert.categories && cert.categories.length > 0 && (
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {cert.categories.map(c => (
                      <span key={c.id} className="badge badge-muted text-xs">{c.name}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => { setEditing(cert); setShowForm(true); }}
                  className="p-2 rounded-lg text-text-muted hover:text-navy hover:bg-bg-soft transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(cert.id)}
                  className="p-2 rounded-lg text-text-muted hover:text-error hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <CertForm
          tenant={tenant}
          categories={categories}
          issuers={issuers}
          editing={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={() => { setShowForm(false); setEditing(null); loadData(); }}
        />
      )}
    </div>
  );
}

function CertForm({
  tenant, categories, issuers, editing, onClose, onSaved,
}: {
  tenant: Tenant;
  categories: Category[];
  issuers: Issuer[];
  editing: CertWithCats | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(editing?.name || '');
  const [issuerId, setIssuerId] = useState(editing?.issuer_id || '');
  const [issuerInput, setIssuerInput] = useState('');
  const [showNewIssuer, setShowNewIssuer] = useState(false);
  const [issueDate, setIssueDate] = useState(editing?.issue_date || '');
  const [expirationDate, setExpirationDate] = useState(editing?.expiration_date || '');
  const [description, setDescription] = useState(editing?.description || '');
  const [photoPath, setPhotoPath] = useState(editing?.photo_path || '');
  const [photoBackPath, setPhotoBackPath] = useState(editing?.photo_back_path || '');
  const [pdfPath, setPdfPath] = useState(editing?.pdf_path || '');
  const [isPublic, setIsPublic] = useState(editing?.is_public ?? true);
  const [selectedCats, setSelectedCats] = useState<string[]>(editing?.categories?.map(c => c.id) || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState('');

  const uploadFile = async (file: File, type: 'photo' | 'photo_back' | 'pdf') => {
    setUploading(type);
    setError('');
    const ext = file.name.split('.').pop();
    const path = `${tenant.id}/cert-${type}-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from(CERT_BUCKET).upload(path, file);
    setUploading('');
    if (uploadError) {
      setError(`Upload failed: ${uploadError.message}`);
    } else {
      if (type === 'photo') setPhotoPath(path);
      if (type === 'photo_back') setPhotoBackPath(path);
      if (type === 'pdf') setPdfPath(path);
    }
  };

  const handleSave = async () => {
    setError('');
    if (!name.trim()) { setError('Certification name is required'); return; }
    if (selectedCats.length === 0) { setError('Select at least one category'); return; }
    setSaving(true);

    let finalIssuerId = issuerId || null;

    // Handle new issuer
    if (showNewIssuer && issuerInput.trim()) {
      const { data: newIssuer, error: issuerError } = await supabase
        .from('issuers')
        .insert({ tenant_id: tenant.id, name: issuerInput.trim() })
        .select()
        .single();
      if (issuerError) {
        // Maybe already exists
        const { data: existing } = await supabase
          .from('issuers')
          .select('*')
          .eq('tenant_id', tenant.id)
          .eq('name', issuerInput.trim())
          .maybeSingle();
        if (existing) finalIssuerId = existing.id;
        else { setError(issuerError.message); setSaving(false); return; }
      } else {
        finalIssuerId = newIssuer.id;
      }
    }

    const certData = {
      tenant_id: tenant.id,
      name: name.trim(),
      issuer_id: finalIssuerId,
      issue_date: issueDate || null,
      expiration_date: expirationDate || null,
      description: description.trim(),
      photo_path: photoPath,
      photo_back_path: photoBackPath,
      pdf_path: pdfPath,
      is_public: isPublic,
      sort_order: editing?.sort_order ?? 0,
    };

    if (editing) {
      const { error: updateError } = await supabase.from('certifications').update(certData).eq('id', editing.id);
      if (updateError) { setError(updateError.message); setSaving(false); return; }

      // Update categories: delete old, insert new
      await supabase.from('certification_categories').delete().eq('certification_id', editing.id);
      if (selectedCats.length > 0) {
        await supabase.from('certification_categories').insert(
          selectedCats.map(catId => ({ certification_id: editing.id, category_id: catId }))
        );
      }
    } else {
      const maxSort = 0; // Could compute from existing
      const { data: newCert, error: insertError } = await supabase
        .from('certifications')
        .insert({ ...certData, sort_order: maxSort })
        .select()
        .single();
      if (insertError) { setError(insertError.message); setSaving(false); return; }

      if (selectedCats.length > 0) {
        await supabase.from('certification_categories').insert(
          selectedCats.map(catId => ({ certification_id: newCert.id, category_id: catId }))
        );
      }
    }

    setSaving(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.7)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin animate-scale-in">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-xl font-bold text-text-primary">{editing ? 'Edit Certification' : 'Add Certification'}</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-6 space-y-4">
          {error && <div className="rounded-xl p-3 text-sm" style={{ color: '#b91c1c', background: '#fef2f2' }}>{error}</div>}

          <div>
            <label className="form-label">Certification Name <span style={{ color: '#b91c1c' }}>*</span></label>
            <input className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. NRA Pistol Instructor" />
          </div>

          <div>
            <label className="form-label">Certification Issuer</label>
            {!showNewIssuer ? (
              <div className="flex gap-2">
                <select
                  className="form-input flex-1"
                  value={issuerId}
                  onChange={e => setIssuerId(e.target.value)}
                >
                  <option value="">Select issuer...</option>
                  {issuers.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
                <button type="button" onClick={() => { setShowNewIssuer(true); setIssuerId(''); }} className="btn-secondary text-sm whitespace-nowrap">
                  <Plus className="w-4 h-4" /> New
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  className="form-input flex-1"
                  value={issuerInput}
                  onChange={e => setIssuerInput(e.target.value)}
                  placeholder="Type new issuer name"
                />
                <button type="button" onClick={() => { setShowNewIssuer(false); setIssuerInput(''); }} className="btn-secondary text-sm whitespace-nowrap">
                  Cancel
                </button>
              </div>
            )}
            <p className="form-hint">Select from previous entries or create a new one.</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Issue Date</label>
              <input type="date" className="form-input" value={issueDate} onChange={e => setIssueDate(e.target.value)} />
            </div>
            <div>
              <label className="form-label">Expiration Date (optional)</label>
              <input type="date" className="form-input" value={expirationDate} onChange={e => setExpirationDate(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="form-label">Brief Description (optional)</label>
            <input className="form-input" value={description} onChange={e => setDescription(e.target.value)} placeholder="One-line description" />
          </div>

          <div>
            <label className="form-label">Categories <span style={{ color: '#b91c1c' }}>*</span></label>
            <div className="flex flex-wrap gap-2">
              {categories.map(cat => (
                <label key={cat.id} className={`cursor-pointer badge ${selectedCats.includes(cat.id) ? 'badge-gold' : 'badge-muted'}`}>
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={selectedCats.includes(cat.id)}
                    onChange={e => {
                      if (e.target.checked) setSelectedCats([...selectedCats, cat.id]);
                      else setSelectedCats(selectedCats.filter(id => id !== cat.id));
                    }}
                  />
                  {cat.name}
                </label>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="form-label">Certification Photo</label>
              <div className="flex flex-col items-center gap-2">
                <div className="w-full aspect-[3/2] rounded-lg overflow-hidden bg-bg-soft border border-gray-200 flex items-center justify-center">
                  {photoPath ? <img src={getStorageUrl(photoPath)} alt="Front" className="w-full h-full object-cover" /> : <ImageIcon className="w-6 h-6 text-text-subtle" />}
                </div>
                <label className="btn-secondary text-xs cursor-pointer w-full justify-center">
                  {uploading === 'photo' ? 'Uploading...' : 'Upload'}
                  <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0], 'photo')} />
                </label>
                {photoPath && <button onClick={() => setPhotoPath('')} className="text-xs" style={{ color: '#b91c1c' }}>Remove</button>}
              </div>
            </div>

            <div>
              <label className="form-label">Photo Back (optional)</label>
              <div className="flex flex-col items-center gap-2">
                <div className="w-full aspect-[3/2] rounded-lg overflow-hidden bg-bg-soft border border-gray-200 flex items-center justify-center">
                  {photoBackPath ? <img src={getStorageUrl(photoBackPath)} alt="Back" className="w-full h-full object-cover" /> : <ImageIcon className="w-6 h-6 text-text-subtle" />}
                </div>
                <label className="btn-secondary text-xs cursor-pointer w-full justify-center">
                  {uploading === 'photo_back' ? 'Uploading...' : 'Upload'}
                  <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0], 'photo_back')} />
                </label>
                {photoBackPath && <button onClick={() => setPhotoBackPath('')} className="text-xs" style={{ color: '#b91c1c' }}>Remove</button>}
              </div>
            </div>

            <div>
              <label className="form-label">PDF Document</label>
              <div className="flex flex-col items-center gap-2">
                <div className="w-full aspect-[3/2] rounded-lg bg-bg-soft border border-gray-200 flex items-center justify-center">
                  {pdfPath ? <FileText className="w-6 h-6 text-success" style={{ color: '#16a34a' }} /> : <FileText className="w-6 h-6 text-text-subtle" />}
                </div>
                <label className="btn-secondary text-xs cursor-pointer w-full justify-center">
                  {uploading === 'pdf' ? 'Uploading...' : 'Upload'}
                  <input type="file" accept="application/pdf" className="hidden" onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0], 'pdf')} />
                </label>
                {pdfPath && <button onClick={() => setPdfPath('')} className="text-xs" style={{ color: '#b91c1c' }}>Remove</button>}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} className="w-5 h-5 rounded accent-gold" />
            <span className="text-sm text-text-dark">Visible on public page</span>
          </label>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-end gap-3 rounded-b-2xl">
          <button onClick={onClose} className="btn-secondary text-sm">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary text-sm">
            {saving ? 'Saving...' : 'Save'} <Save className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
