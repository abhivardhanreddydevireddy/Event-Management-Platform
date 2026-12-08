import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../api/client';

function toLocalInputValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function TicketManager({ event, onEventUpdated }) {
  const [maxCapacity, setMaxCapacity] = useState(event.max_capacity ?? '');
  const [regStart, setRegStart] = useState(() => toLocalInputValue(event.registration_start));
  const [regEnd, setRegEnd] = useState(() => toLocalInputValue(event.registration_end));
  const [categories, setCategories] = useState(() =>
    (event.ticket_categories || []).map((tc) => ({
      id: tc.id,
      name: tc.name,
      description: tc.description || '',
      quantity: tc.quantity,
      registered_count: tc.registered_count,
    }))
  );
  const [saving, setSaving] = useState(false);

  const addCategory = () => {
    setCategories((prev) => [
      ...prev,
      { id: null, name: '', description: '', quantity: 50, registered_count: 0 },
    ]);
  };

  const updateCategory = (idx, patch) => {
    setCategories((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const removeCategory = (idx) => {
    const target = categories[idx];
    if (target.registered_count > 0) {
      toast.error('Cannot remove a ticket category that already has registrations.');
      return;
    }
    setCategories((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (categories.length === 0) {
      toast.error('Add at least one ticket category.');
      return;
    }
    for (const cat of categories) {
      if (!cat.name.trim()) {
        toast.error('Every ticket category needs a name.');
        return;
      }
      if (!cat.quantity || Number(cat.quantity) < 1) {
        toast.error(`Ticket "${cat.name}" quantity must be at least 1.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        max_capacity: maxCapacity === '' ? null : Number(maxCapacity),
        registration_start: regStart ? new Date(regStart).toISOString() : null,
        registration_end: regEnd ? new Date(regEnd).toISOString() : null,
        categories: categories.map((cat, idx) => ({
          id: cat.id,
          name: cat.name.trim(),
          description: cat.description?.trim() || null,
          quantity: Number(cat.quantity),
          sort_order: idx,
        })),
      };
      const res = await api.put(`/events/${event.id}/tickets`, payload);
      onEventUpdated(res.data);
      setCategories(
        res.data.ticket_categories.map((tc) => ({
          id: tc.id,
          name: tc.name,
          description: tc.description || '',
          quantity: tc.quantity,
          registered_count: tc.registered_count,
        }))
      );
      toast.success('Ticket settings saved');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save ticket settings'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Ticket Categories &amp; Capacity</h2>
          <p className="text-xs text-slate-500">
            All passes are free. Registrations stop automatically when seats run out or the deadline passes.
          </p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Tickets'}
        </button>
      </div>

      <div className="card p-5 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900">Event Capacity &amp; Registration Window</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Max Event Registrations
            </label>
            <input
              type="number"
              min={1}
              className="input-field"
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(e.target.value)}
              placeholder="Leave blank for sum of tickets"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Registration Starts (Optional)
            </label>
            <input
              type="datetime-local"
              className="input-field"
              value={regStart}
              onChange={(e) => setRegStart(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Registration Ends (Optional)
            </label>
            <input
              type="datetime-local"
              className="input-field"
              value={regEnd}
              onChange={(e) => setRegEnd(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Free Ticket Categories</h3>
          <button type="button" onClick={addCategory} className="btn-secondary py-1.5 px-3 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Ticket Tier
          </button>
        </div>

        <div className="space-y-3">
          {categories.map((cat, idx) => (
            <div
              key={cat.id || `new-${idx}`}
              className="grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-slate-700">Category Name</label>
                <input
                  className="input-field"
                  placeholder="e.g., Student Pass, VIP, General"
                  value={cat.name}
                  onChange={(e) => updateCategory(idx, { name: e.target.value })}
                  required
                />
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-slate-700">Description (Optional)</label>
                <input
                  className="input-field"
                  placeholder="Who is this pass for?"
                  value={cat.description}
                  onChange={(e) => updateCategory(idx, { description: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Seats ({cat.registered_count} used)
                </label>
                <input
                  type="number"
                  min={Math.max(1, cat.registered_count)}
                  className="input-field"
                  value={cat.quantity}
                  onChange={(e) => updateCategory(idx, { quantity: e.target.value })}
                  required
                />
              </div>
              <div className="flex justify-end sm:col-span-2">
                <button
                  type="button"
                  onClick={() => removeCategory(idx)}
                  disabled={categories.length <= 1 || cat.registered_count > 0}
                  className="btn-danger px-3 py-2 text-xs"
                  title={
                    cat.registered_count > 0
                      ? 'Cannot delete category with existing registrations'
                      : 'Remove category'
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
