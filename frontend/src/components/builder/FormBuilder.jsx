import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../api/client';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
  { value: 'file_upload', label: 'File Upload (Bonus)' },
];

const QUICK_PRESETS = [
  { id: 'college', label: 'College / University', type: 'short_text', required: true },
  { id: 'course_branch', label: 'Course / Branch', type: 'short_text', required: false },
  { id: 'year_of_study', label: 'Year of Study', type: 'dropdown', required: false, options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'] },
  { id: 'company', label: 'Company', type: 'short_text', required: false },
  { id: 'designation', label: 'Designation', type: 'short_text', required: false },
  { id: 'age', label: 'Age', type: 'number', required: false, rules: { minValue: 10, maxValue: 100 } },
  { id: 'gender', label: 'Gender', type: 'radio', required: false, options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'] },
  { id: 'address', label: 'Address', type: 'long_text', required: false },
];

function makeFieldId(label) {
  const base = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return `${base || 'field'}_${Math.floor(Math.random() * 1000)}`;
}

export default function FormBuilder({ event, onEventUpdated }) {
  const [fields, setFields] = useState(() => structuredClone(event.form_schema || []));
  const [saving, setSaving] = useState(false);

  const addBlankField = () => {
    setFields((prev) => [
      ...prev,
      {
        id: `field_${Date.now()}`,
        label: 'New Field',
        type: 'short_text',
        required: false,
        placeholder: '',
        options: [],
        rules: {},
      },
    ]);
  };

  const addPreset = (preset) => {
    const exists = fields.some((f) => f.id === preset.id);
    setFields((prev) => [
      ...prev,
      {
        id: exists ? makeFieldId(preset.label) : preset.id,
        label: preset.label,
        type: preset.type,
        required: preset.required,
        placeholder: '',
        options: preset.options ? [...preset.options] : [],
        rules: preset.rules ? { ...preset.rules } : {},
      },
    ]);
  };

  const updateField = (idx, patch) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const moveField = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setFields(copy);
  };

  const removeField = (idx) => {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (fields.length === 0) {
      toast.error('Add at least one field to the registration form.');
      return;
    }
    for (const f of fields) {
      if (!f.label?.trim()) {
        toast.error('Every field must have a label.');
        return;
      }
      if ((f.type === 'dropdown' || f.type === 'radio') && (!f.options || f.options.length === 0)) {
        toast.error(`"${f.label}" requires at least one option.`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await api.put(`/events/${event.id}/form-schema`, { form_schema: fields });
      onEventUpdated(res.data);
      toast.success('Registration form saved');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save registration form'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Dynamic Registration Form Builder</h2>
          <p className="text-xs text-slate-500">
            Configure the exact fields participants fill out on your public event page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={addBlankField} className="btn-secondary">
            <Plus className="h-4 w-4" /> Add Custom Field
          </button>
          <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Form'}
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="card p-4">
        <div className="mb-2 text-xs font-medium text-slate-700">Quick-Add Common Fields:</div>
        <div className="flex flex-wrap gap-2">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => addPreset(preset)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
            >
              + {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Fields List */}
      <div className="space-y-3">
        {fields.map((field, idx) => {
          const needsOptions = ['dropdown', 'radio', 'checkbox'].includes(field.type);
          const isText = ['short_text', 'long_text'].includes(field.type);
          const isNumber = field.type === 'number';

          return (
            <div key={field.id} className="card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <span className="text-xs font-semibold text-slate-500">
                  Field #{idx + 1} <span className="font-mono text-slate-400">({field.id})</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveField(idx, -1)}
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === fields.length - 1}
                    onClick={() => moveField(idx, 1)}
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Remove field"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Field Label</label>
                  <input
                    className="input-field"
                    value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Field Type</label>
                  <select
                    className="input-field"
                    value={field.type}
                    onChange={(e) => updateField(idx, { type: e.target.value })}
                  >
                    {FIELD_TYPES.map((ft) => (
                      <option key={ft.value} value={ft.value}>
                        {ft.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end sm:col-span-3">
                  <label className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(field.required)}
                      onChange={(e) => updateField(idx, { required: e.target.checked })}
                    />
                    Mandatory field
                  </label>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Placeholder (Optional)</label>
                  <input
                    className="input-field"
                    value={field.placeholder || ''}
                    onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                  />
                </div>

                {isText && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Min Length</label>
                      <input
                        type="number"
                        min={0}
                        className="input-field"
                        value={field.rules?.minLength ?? ''}
                        onChange={(e) =>
                          updateField(idx, {
                            rules: {
                              ...(field.rules || {}),
                              minLength: e.target.value === '' ? null : Number(e.target.value),
                            },
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Max Length</label>
                      <input
                        type="number"
                        min={1}
                        className="input-field"
                        value={field.rules?.maxLength ?? ''}
                        onChange={(e) =>
                          updateField(idx, {
                            rules: {
                              ...(field.rules || {}),
                              maxLength: e.target.value === '' ? null : Number(e.target.value),
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                )}

                {isNumber && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Min Value</label>
                      <input
                        type="number"
                        className="input-field"
                        value={field.rules?.minValue ?? ''}
                        onChange={(e) =>
                          updateField(idx, {
                            rules: {
                              ...(field.rules || {}),
                              minValue: e.target.value === '' ? null : Number(e.target.value),
                            },
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Max Value</label>
                      <input
                        type="number"
                        className="input-field"
                        value={field.rules?.maxValue ?? ''}
                        onChange={(e) =>
                          updateField(idx, {
                            rules: {
                              ...(field.rules || {}),
                              maxValue: e.target.value === '' ? null : Number(e.target.value),
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                )}
              </div>

              {needsOptions && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Options (comma-separated{field.type === 'checkbox' ? ', or leave empty for single agreement checkbox' : ''})
                  </label>
                  <input
                    className="input-field"
                    placeholder="Option 1, Option 2, Option 3"
                    value={(field.options || []).join(', ')}
                    onChange={(e) =>
                      updateField(idx, {
                        options: e.target.value.split(',').map((s) => s.trimStart()),
                      })
                    }
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
