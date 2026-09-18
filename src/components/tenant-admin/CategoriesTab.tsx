import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, GripVertical, FolderTree } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Tenant, Category } from '@/types';

export default function CategoriesTab({ tenant }: { tenant: Tenant }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('categories')
      .select('*')
      .eq('tenant_id', tenant.id)
      .order('sort_order');
    if (queryError) setError(queryError.message);
    else setCategories(data || []);
    setLoading(false);
  }, [tenant.id]);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    setError('');
    const maxSort = categories.reduce((max, c) => Math.max(max, c.sort_order), -1);
    const { error: insertError } = await supabase
      .from('categories')
      .insert({ tenant_id: tenant.id, name: newName.trim(), sort_order: maxSort + 1 });
    setAdding(false);
    if (insertError) {
      setError(insertError.message);
    } else {
      setNewName('');
      await loadCategories();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this category? Certifications in this category will be unlinked but not deleted.')) return;
    const { error: deleteError } = await supabase.from('categories').delete().eq('id', id);
    if (deleteError) setError(deleteError.message);
    else await loadCategories();
  };

  const handleRename = async (id: string, name: string) => {
    const { error: updateError } = await supabase.from('categories').update({ name }).eq('id', id);
    if (updateError) setError(updateError.message);
    else await loadCategories();
  };

  const atLimit = categories.length >= tenant.max_categories;

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl p-4 text-sm" style={{ color: '#b91c1c', background: '#fef2f2' }}>
          {error}
        </div>
      )}

      {/* Add new category */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <FolderTree className="w-5 h-5 text-navy" />
          <h2 className="text-lg font-bold text-text-primary">Manage Categories</h2>
        </div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-text-muted">
            {categories.length} of {tenant.max_categories} {tenant.max_categories === 10 ? '(Professional)' : '(Free)'} categories used
          </span>
          {atLimit && tenant.plan === 'free' && (
            <span className="text-xs text-gold-600" style={{ color: '#d97706' }}>
              Upgrade to Professional for up to 10 categories
            </span>
          )}
        </div>

        <div className="flex gap-2 mb-4">
          <input
            className="form-input flex-1"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !atLimit && handleAdd()}
            placeholder="New category name"
            disabled={atLimit}
          />
          <button onClick={handleAdd} disabled={adding || atLimit || !newName.trim()} className="btn-primary whitespace-nowrap">
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        {loading ? (
          <div className="text-center py-8 text-text-muted text-sm">Loading categories...</div>
        ) : categories.length === 0 ? (
          <div className="text-center py-8 text-text-muted text-sm">No categories yet. Add one above.</div>
        ) : (
          <div className="space-y-2">
            {categories.map(cat => (
              <div key={cat.id} className="flex items-center gap-3 p-3 bg-bg-light rounded-xl border border-gray-100 group">
                <GripVertical className="w-4 h-4 text-text-subtle flex-shrink-0" />
                <input
                  className="form-input flex-1 bg-white"
                  defaultValue={cat.name}
                  onBlur={e => { if (e.target.value !== cat.name) handleRename(cat.id, e.target.value); }}
                />
                <button
                  onClick={() => handleDelete(cat.id)}
                  className="text-text-subtle hover:text-error p-2 rounded-lg hover:bg-red-50 transition-colors"
                  style={{ color: undefined }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
