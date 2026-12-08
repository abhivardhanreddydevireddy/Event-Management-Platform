import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, Menu, Plus, Shield, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage, resolveMediaUrl } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
  const { organization, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to={organization ? '/dashboard' : '/'} className="flex items-center gap-2 font-semibold text-slate-900">
            <Calendar className="h-5 w-5 text-blue-600" />
            <span>EventCraft</span>
          </Link>

          {organization && (
            <nav className="hidden items-center gap-4 text-sm md:flex">
              <Link to="/dashboard" className="text-slate-600 hover:text-slate-900">
                Dashboard
              </Link>
              <Link to="/events/new" className="text-slate-600 hover:text-slate-900">
                Create Event
              </Link>
              <Link to="/event/techfest-2027" className="text-slate-600 hover:text-slate-900">
                Sample Event
              </Link>
            </nav>
          )}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {organization ? (
            <>
              <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1">
                {organization.logo_url ? (
                  <img
                    src={resolveMediaUrl(organization.logo_url)}
                    alt={organization.name}
                    className="h-5 w-5 rounded object-cover"
                  />
                ) : null}
                <span className="text-xs font-medium text-slate-700">{organization.name}</span>
              </div>
              <Link to="/events/new" className="btn-primary py-1.5 px-3 text-xs">
                <Plus className="h-3.5 w-3.5" /> New Event
              </Link>
              <button onClick={handleLogout} className="btn-secondary py-1.5 px-3 text-xs">
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/admin/login" className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 mr-2">
                <Shield className="h-3.5 w-3.5" /> Admin
              </Link>
              <Link to="/login" className="btn-secondary py-1.5 px-3 text-xs">
                Log in
              </Link>
              <Link to="/signup" className="btn-primary py-1.5 px-3 text-xs">
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 space-y-2 md:hidden">
          {organization ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="block rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
              >
                Dashboard
              </Link>
              <Link
                to="/events/new"
                onClick={() => setMobileOpen(false)}
                className="block rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
              >
                Create Event
              </Link>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="block w-full text-left rounded px-2 py-1.5 text-sm text-red-600 hover:bg-red-50"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                onClick={() => setMobileOpen(false)}
                className="block rounded px-2 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50"
              >
                Sign up
              </Link>
              <Link
                to="/admin/login"
                onClick={() => setMobileOpen(false)}
                className="block rounded px-2 py-1.5 text-sm text-slate-500 hover:bg-slate-100"
              >
                Admin Login
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}

const STATUS_STYLES = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-amber-50 text-amber-800 border-amber-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  taken_down: 'bg-red-100 text-red-800 border-red-300',
};

const STATUS_LABELS = {
  draft: 'Draft',
  published: 'Published',
  closed: 'Closed',
  cancelled: 'Cancelled',
  taken_down: 'Taken Down',
};

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] || STATUS_STYLES.draft
      }`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center py-12 text-sm text-slate-500">
      <div className="mr-2.5 h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
      {label}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      {Icon && <Icon className="mx-auto mb-3 h-8 w-8 text-slate-400" />}
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ImageUploadField({
  label,
  value,
  onChange,
  uploadEndpoint = '/uploads/org?folder=event_media',
  helperText,
}) {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      const res = await api.post(uploadEndpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onChange(res.data.url);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to upload image'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      {label && <label className="mb-1 block text-xs font-medium text-slate-700">{label}</label>}
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <div className="relative h-16 w-24 overflow-hidden rounded border border-slate-200 bg-slate-100">
            <img src={resolveMediaUrl(value)} alt={label || 'Uploaded'} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute right-1 top-1 rounded bg-white/90 p-0.5 text-slate-700 shadow hover:bg-white"
              title="Remove image"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : null}
        <label className="btn-secondary cursor-pointer py-1.5 px-3 text-xs">
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Uploading...' : value ? 'Replace Image' : 'Upload Image'}
          <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} disabled={uploading} />
        </label>
      </div>
      {helperText && <p className="mt-1 text-xs text-slate-500">{helperText}</p>}
    </div>
  );
}
