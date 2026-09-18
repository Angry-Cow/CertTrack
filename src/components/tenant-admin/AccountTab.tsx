import { useState, useEffect } from 'react';
import { Save, Check, Lock, Unlock, Upload, X, CreditCard, Loader2, Gift } from 'lucide-react';
import { supabase, CERT_BUCKET, getStorageUrl } from '@/lib/supabase';
import type { Tenant, SiteSettings } from '@/types';

export default function AccountTab({ tenant, onUpdate }: { tenant: Tenant; onUpdate: () => Promise<void> }) {
  const [fullName, setFullName] = useState(tenant.full_name);
  const [title, setTitle] = useState(tenant.title);
  const [company, setCompany] = useState(tenant.company);
  const [bio, setBio] = useState(tenant.bio);
  const [photoPath, setPhotoPath] = useState(tenant.photo_path);
  const [logoPath, setLogoPath] = useState(tenant.logo_path);
  const [isPasscodeProtected, setIsPasscodeProtected] = useState(tenant.is_passcode_protected);
  const [passcode, setPasscode] = useState(tenant.passcode);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);

  useEffect(() => {
    supabase.rpc('get_site_settings').then(({ data }) => {
      if (data && data.length > 0) setPaymentsEnabled(data[0].payments_enabled);
    });
  }, []);

  const handleUpgrade = async () => {
    setUpgrading(true);
    setError('');
    try {
      const { VITE_SUPABASE_URL } = import.meta.env;
      const session = await supabase.auth.getSession();
      const response = await fetch(`${VITE_SUPABASE_URL}/functions/v1/create-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.data.session?.access_token}`,
        },
        body: JSON.stringify({ tenantId: tenant.id, slug: tenant.slug }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `Request failed (${response.status})`);
      }
      const { url } = await response.json();
      if (url) window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start upgrade');
    } finally {
      setUpgrading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSaved(false);
    const { error: updateError } = await supabase
      .from('tenants')
      .update({
        full_name: fullName,
        title,
        company,
        bio,
        photo_path: photoPath,
        logo_path: logoPath,
        is_passcode_protected: isPasscodeProtected,
        passcode: isPasscodeProtected ? passcode : '',
      })
      .eq('id', tenant.id);

    setSaving(false);
    if (updateError) {
      setError(updateError.message);
    } else {
      setSaved(true);
      await onUpdate();
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const uploadFile = async (file: File, type: 'photo' | 'logo') => {
    const setUploading = type === 'photo' ? setUploadingPhoto : setUploadingLogo;
    const setPath = type === 'photo' ? setPhotoPath : setLogoPath;
    setUploading(true);
    setError('');
    const ext = file.name.split('.').pop();
    const path = `${tenant.id}/${type}-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from(CERT_BUCKET)
      .upload(path, file);
    setUploading(false);
    if (uploadError) {
      setError(`Failed to upload ${type}: ${uploadError.message}`);
    } else {
      setPath(path);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl p-4 text-sm" style={{ color: '#b91c1c', background: '#fef2f2' }}>
          {error}
        </div>
      )}

      {/* Profile Section */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-text-primary mb-4">Profile Information</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="form-label">Full Name</label>
            <input className="form-input" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" />
          </div>
          <div>
            <label className="form-label">Title</label>
            <input className="form-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Certified Instructor" />
          </div>
          <div>
            <label className="form-label">Company</label>
            <input className="form-input" value={company} onChange={e => setCompany(e.target.value)} placeholder="Company name (optional)" />
          </div>
          <div>
            <label className="form-label">Profile URL</label>
            <input className="form-input bg-gray-50" value={`/${tenant.slug}`} disabled />
          </div>
        </div>
        <div className="mt-4">
          <label className="form-label">Brief Bio</label>
          <textarea
            className="form-input min-h-[80px] resize-y"
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="A short professional bio displayed on your public page"
          />
        </div>
      </div>

      {/* Photos Section */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-text-primary mb-4">Photos & Logo</h2>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Profile Photo */}
          <div>
            <label className="form-label">Profile Photo (optional)</label>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-bg-soft border border-gray-200 flex items-center justify-center">
                {photoPath ? (
                  <img src={getStorageUrl(photoPath)} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <Upload className="w-6 h-6 text-text-subtle" />
                )}
              </div>
              <div className="flex-1">
                <label className="btn-secondary text-sm cursor-pointer">
                  {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0], 'photo')} />
                </label>
                {photoPath && (
                  <button onClick={() => setPhotoPath('')} className="text-xs text-error ml-2 hover:underline" style={{ color: '#b91c1c' }}>
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Logo */}
          <div>
            <label className="form-label">Company Logo (optional)</label>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-bg-soft border border-gray-200 flex items-center justify-center">
                {logoPath ? (
                  <img src={getStorageUrl(logoPath)} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <Upload className="w-6 h-6 text-text-subtle" />
                )}
              </div>
              <div className="flex-1">
                <label className="btn-secondary text-sm cursor-pointer">
                  {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                  <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0], 'logo')} />
                </label>
                {logoPath && (
                  <button onClick={() => setLogoPath('')} className="text-xs text-error ml-2 hover:underline" style={{ color: '#b91c1c' }}>
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Security Section */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-text-primary mb-4">Page Access</h2>
        <div className="space-y-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isPasscodeProtected}
              onChange={e => setIsPasscodeProtected(e.target.checked)}
              className="mt-1 w-5 h-5 rounded accent-gold"
            />
            <div>
              <div className="flex items-center gap-2 font-semibold text-text-dark">
                {isPasscodeProtected ? <Lock className="w-4 h-4 text-gold" /> : <Unlock className="w-4 h-4 text-text-muted" />}
                Require passcode to view certifications
              </div>
              <p className="text-sm text-text-muted mt-1" style={{ fontFamily: 'var(--font-secondary)' }}>
                When enabled, visitors must enter a passcode before viewing your certifications page.
              </p>
            </div>
          </label>

          {isPasscodeProtected && (
            <div className="pl-8 animate-fade-in">
              <label className="form-label">Passcode</label>
              <input
                className="form-input max-w-xs"
                value={passcode}
                onChange={e => setPasscode(e.target.value)}
                placeholder="Enter a passcode"
              />
              <p className="form-hint">Share this passcode with people who should have access.</p>
            </div>
          )}
        </div>
      </div>

      {/* Plan Section */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-text-primary mb-4">Subscription</h2>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`badge ${tenant.plan === 'paid' ? 'badge-gold' : 'badge-muted'}`}>
                {tenant.plan === 'paid' ? 'Professional Plan' : 'Free Plan'}
              </span>
              {tenant.is_grandfathered && (
                <span className="badge badge-amber flex items-center gap-1">
                  <Gift className="w-3 h-3" /> Free for Life
                </span>
              )}
            </div>
            <div className="text-sm text-text-muted mt-2" style={{ fontFamily: 'var(--font-secondary)' }}>
              {tenant.plan === 'paid'
                ? `Active${tenant.subscription_expires_at ? ` until ${new Date(tenant.subscription_expires_at).toLocaleDateString()}` : ''}`
                : `Limited to ${tenant.max_categories} categories and ${tenant.max_certifications} certifications`}
            </div>
            {tenant.is_grandfathered && (
              <div className="text-xs mt-1" style={{ color: '#d97706' }}>
                Your account was created before payments were enabled. You will never be billed.
              </div>
            )}
          </div>
          {tenant.plan === 'free' && !tenant.is_grandfathered && paymentsEnabled && (
            <button onClick={handleUpgrade} disabled={upgrading} className="btn-primary text-sm">
              {upgrading ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</> : <><CreditCard className="w-4 h-4" /> Upgrade to Professional</>}
            </button>
          )}
          {tenant.plan === 'free' && !tenant.is_grandfathered && !paymentsEnabled && (
            <div className="text-xs text-text-muted" style={{ fontFamily: 'var(--font-secondary)' }}>
              Payments are not yet enabled. Check back later to upgrade.
            </div>
          )}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center gap-3">
        <button onClick={handleSave} disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Changes'}
          {saved && <Check className="w-4 h-4" />}
        </button>
        {saved && <span className="text-sm text-success" style={{ color: '#16a34a' }}>Saved successfully</span>}
      </div>

      {/* Change Password Section */}
      <ChangePasswordSection />
    </div>
  );
}

function ChangePasswordSection() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!newPassword || !confirmPassword) { setError('All fields are required'); return; }
    if (newPassword !== confirmPassword) { setError('Passwords do not match'); return; }
    if (newPassword.length < 6) { setError('Password must be at least 6 characters'); return; }
    setChanging(true);
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    setChanging(false);
    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess('Password changed successfully.');
      setNewPassword(''); setConfirmPassword('');
      setTimeout(() => setSuccess(''), 5000);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-4">
        <Lock className="w-5 h-5 text-navy" />
        <h2 className="text-lg font-bold text-text-primary">Change Password</h2>
      </div>
      {error && <div className="rounded-xl p-3 text-sm mb-4" style={{ color: '#b91c1c', background: '#fef2f2' }}>{error}</div>}
      {success && <div className="rounded-xl p-3 text-sm mb-4 flex items-center gap-2" style={{ color: '#16a34a', background: '#f0fdf4' }}><Check className="w-4 h-4" /> {success}</div>}
      <form onSubmit={handleChange} className="space-y-4">
        <div>
          <label className="form-label">New Password</label>
          <input type="password" className="form-input" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min. 6 characters" />
        </div>
        <div>
          <label className="form-label">Confirm New Password</label>
          <input type="password" className="form-input" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" />
        </div>
        <button type="submit" disabled={changing} className="btn-secondary text-sm">
          {changing ? <><Loader2 className="w-4 h-4 animate-spin" /> Updating...</> : 'Change Password'}
        </button>
      </form>
    </div>
  );
}
