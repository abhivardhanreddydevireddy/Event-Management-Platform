import { useState } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../api/client';

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^[0-9+\-\s().]+$/;

export default function DynamicRegistrationForm({ event, onRegistered }) {
  const [selectedTicketId, setSelectedTicketId] = useState(() => {
    const firstAvailable = (event.ticket_categories || []).find((tc) => tc.remaining > 0);
    return firstAvailable ? firstAvailable.id : '';
  });
  const [answers, setAnswers] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);

  const schema = event.form_schema || [];
  const categories = event.ticket_categories || [];

  const setAnswer = (fieldId, value) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const handleFileUpload = async (fieldId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setUploadingField(fieldId);
    try {
      const res = await api.post('/uploads/form-file', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAnswer(fieldId, res.data.url);
      toast.success('File uploaded');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'File upload failed'));
    } finally {
      setUploadingField(null);
    }
  };

  const validateClient = () => {
    const errors = {};
    if (!selectedTicketId) {
      errors._ticket = 'Please select an available ticket category.';
    }
    for (const field of schema) {
      const val = answers[field.id];
      const rules = field.rules || {};
      const options = field.options || [];

      if (field.type === 'checkbox' && options.length === 0) {
        if (field.required && !val) errors[field.id] = `${field.label} is required.`;
        continue;
      }

      const empty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '') ||
        (Array.isArray(val) && val.length === 0);

      if (empty) {
        if (field.required) errors[field.id] = `${field.label} is required.`;
        continue;
      }

      if (field.type === 'email' && !EMAIL_RE.test(String(val).trim())) {
        errors[field.id] = 'Enter a valid email address.';
      } else if (field.type === 'phone') {
        const s = String(val).trim();
        const digits = s.replace(/\D/g, '');
        if (!PHONE_RE.test(s) || digits.length < 7 || digits.length > 15) {
          errors[field.id] = 'Enter a valid phone number.';
        }
      } else if ((field.type === 'short_text' || field.type === 'long_text') && typeof val === 'string') {
        const len = val.trim().length;
        if (rules.minLength != null && len < Number(rules.minLength)) {
          errors[field.id] = `Must be at least ${rules.minLength} characters.`;
        } else if (rules.maxLength != null && len > Number(rules.maxLength)) {
          errors[field.id] = `Must be at most ${rules.maxLength} characters.`;
        }
      } else if (field.type === 'number') {
        const num = Number(val);
        if (Number.isNaN(num)) {
          errors[field.id] = 'Must be a valid number.';
        } else {
          if (rules.minValue != null && num < Number(rules.minValue)) {
            errors[field.id] = `Must be at least ${rules.minValue}.`;
          }
          if (rules.maxValue != null && num > Number(rules.maxValue)) {
            errors[field.id] = `Must be at most ${rules.maxValue}.`;
          }
        }
      }
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      toast.error('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post(`/public/events/${event.slug}/register`, {
        ticket_category_id: Number(selectedTicketId),
        answers,
      });
      toast.success('Registration confirmed!');
      onRegistered(res.data);
    } catch (err) {
      const serverErrors = err?.response?.data?.detail?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        setFieldErrors(serverErrors);
      }
      toast.error(extractErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!event.registration_open) {
    return (
      <div className="card p-6 text-center space-y-2">
        <h3 className="text-base font-semibold text-slate-900">Registration Unavailable</h3>
        <p className="text-sm text-slate-600">
          {event.registration_closed_reason || 'Registrations are closed for this event.'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5 space-y-5 shadow-sm">
      <div className="border-b border-slate-200 pb-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">Register for Free</h3>
          {event.remaining_seats != null && (
            <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
              {event.remaining_seats} seats left
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">Select a ticket category and fill in your details.</p>
      </div>

      {/* Ticket Category Selector */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-800">Ticket Category *</label>
        <div className="space-y-2">
          {categories.map((tc) => {
            const soldOut = tc.remaining <= 0;
            const selected = Number(selectedTicketId) === tc.id;
            return (
              <label
                key={tc.id}
                className={`flex cursor-pointer items-start justify-between rounded-md border p-3 text-xs transition-colors ${
                  soldOut
                    ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
                    : selected
                    ? 'border-blue-600 bg-blue-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="ticket_category"
                    value={tc.id}
                    disabled={soldOut}
                    checked={selected}
                    onChange={() => setSelectedTicketId(tc.id)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">{tc.name}</div>
                    {tc.description && <div className="text-slate-500 mt-0.5">{tc.description}</div>}
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <div className="font-semibold text-emerald-700">Free</div>
                  <div className="text-[11px] text-slate-500">
                    {soldOut ? 'Sold out' : `${tc.remaining} left`}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
        {fieldErrors._ticket && <p className="text-xs text-red-600">{fieldErrors._ticket}</p>}
      </div>

      {/* Dynamic Fields */}
      <div className="space-y-3.5">
        {schema.map((field) => {
          const val = answers[field.id];
          const err = fieldErrors[field.id];
          const options = field.options || [];

          return (
            <div key={field.id}>
              {!(field.type === 'checkbox' && options.length === 0) && (
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
              )}

              {field.type === 'long_text' ? (
                <textarea
                  rows={3}
                  className="input-field"
                  placeholder={field.placeholder || ''}
                  value={val || ''}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                />
              ) : field.type === 'dropdown' ? (
                <select
                  className="input-field"
                  value={val || ''}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                >
                  <option value="">{field.placeholder || 'Select an option'}</option>
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.type === 'radio' ? (
                <div className="space-y-1.5 pt-0.5">
                  {options.map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="radio"
                        name={field.id}
                        value={opt}
                        checked={val === opt}
                        onChange={() => setAnswer(field.id, opt)}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              ) : field.type === 'checkbox' && options.length > 0 ? (
                <div className="space-y-1.5 pt-0.5">
                  {options.map((opt) => {
                    const current = Array.isArray(val) ? val : [];
                    const checked = current.includes(opt);
                    return (
                      <label key={opt} className="flex items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...current, opt]
                              : current.filter((item) => item !== opt);
                            setAnswer(field.id, next);
                          }}
                        />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              ) : field.type === 'checkbox' ? (
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => setAnswer(field.id, e.target.checked)}
                  />
                  {field.label} {field.required && <span className="text-red-500">*</span>}
                </label>
              ) : field.type === 'file_upload' ? (
                <div className="flex items-center gap-2">
                  <label className="btn-secondary cursor-pointer py-1.5 px-3 text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingField === field.id
                      ? 'Uploading...'
                      : val
                      ? 'Replace File'
                      : 'Upload File'}
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => handleFileUpload(field.id, e.target.files?.[0])}
                      disabled={uploadingField === field.id}
                    />
                  </label>
                  {val && (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Uploaded
                    </span>
                  )}
                </div>
              ) : (
                <input
                  type={
                    field.type === 'email'
                      ? 'email'
                      : field.type === 'number'
                      ? 'number'
                      : field.type === 'date'
                      ? 'date'
                      : field.type === 'phone'
                      ? 'tel'
                      : 'text'
                  }
                  className="input-field"
                  placeholder={field.placeholder || ''}
                  value={val ?? ''}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                />
              )}

              {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={submitting || uploadingField !== null}
        className="btn-primary w-full py-2.5"
      >
        {submitting ? 'Submitting Registration...' : 'Complete Free Registration'}
      </button>
    </form>
  );
}
