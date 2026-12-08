import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../api/client';
import { LoadingSpinner, StatusBadge } from '../components/common/UI';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/admin/login', { email, password });
      localStorage.setItem('admin_token', res.data.access_token);
      toast.success('Admin signed in');
      navigate('/admin');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Admin login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-blue-600" />
          <h1 className="text-xl font-bold text-slate-900">Platform Admin Login</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Admin Email</label>
            <input
              type="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@eventcraft.com"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
            <input
              type="password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? 'Signing in...' : 'Sign In as Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('organizations');
  const [stats, setStats] = useState(null);
  const [orgs, setOrgs] = useState([]);
  const [events, setEvents] = useState([]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, oRes, eRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/organizations'),
        api.get('/admin/events'),
      ]);
      setStats(sRes.data);
      setOrgs(oRes.data);
      setEvents(eRes.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Admin session expired'));
      localStorage.removeItem('admin_token');
      navigate('/admin/login');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem('admin_token')) {
      navigate('/admin/login');
      return;
    }
    loadAll();
  }, []);

  const toggleOrg = async (orgId) => {
    try {
      const res = await api.patch(`/admin/organizations/${orgId}/toggle-active`);
      setOrgs((prev) =>
        prev.map((o) => (o.id === orgId ? { ...o, is_active: res.data.is_active } : o))
      );
      toast.success(res.data.is_active ? 'Organization activated' : 'Organization deactivated');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const takedownEvent = async (eventId) => {
    const reason = window.prompt(
      'Enter takedown reason:',
      'Reported or inappropriate event content'
    );
    if (!reason) return;
    try {
      const res = await api.post(`/admin/events/${eventId}/takedown`, { reason });
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? { ...ev, status: res.data.status, takedown_reason: res.data.takedown_reason }
            : ev
        )
      );
      toast.success('Event taken down');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const restoreEvent = async (eventId) => {
    try {
      const res = await api.post(`/admin/events/${eventId}/restore`);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId ? { ...ev, status: res.data.status, takedown_reason: null } : ev
        )
      );
      toast.success('Event restored to draft');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading admin console..." />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Platform Admin Console</h1>
          <p className="text-xs text-slate-500">
            Monitor platform registrations, manage organizations, and moderate events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem('admin_token');
            navigate('/admin/login');
          }}
          className="btn-secondary text-xs"
        >
          <LogOut className="h-3.5 w-3.5" /> Admin Logout
        </button>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="card p-4">
            <div className="text-xs text-slate-500">Organizations</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {stats.active_organizations} / {stats.total_organizations}
            </div>
            <div className="text-[11px] text-slate-400">Active / Total</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-slate-500">Total Events</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">{stats.total_events}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-slate-500">Published Events</div>
            <div className="mt-1 text-2xl font-bold text-emerald-700">{stats.published_events}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-slate-500">Total Platform Registrations</div>
            <div className="mt-1 text-2xl font-bold text-blue-600">{stats.total_registrations}</div>
          </div>
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('organizations')}
          className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
            tab === 'organizations' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Organizations ({orgs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('events')}
          className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
            tab === 'events' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Events ({events.length})
        </button>
      </div>

      {tab === 'organizations' ? (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Events</th>
                <th className="px-4 py-3">Registrations</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {orgs.map((org) => (
                <tr key={org.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{org.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{org.email}</div>
                    <div>{org.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{org.event_count}</td>
                  <td className="px-4 py-3 text-xs">{org.registration_count}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        org.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {org.is_active ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleOrg(org.id)}
                      className={org.is_active ? 'btn-danger py-1 px-2.5 text-xs' : 'btn-secondary py-1 px-2.5 text-xs'}
                    >
                      {org.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Registrations</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{ev.title}</div>
                    <Link
                      to={`/event/${ev.slug}`}
                      target="_blank"
                      className="text-xs text-blue-600 hover:underline"
                    >
                      /event/{ev.slug}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{ev.organization_name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{ev.event_date}</td>
                  <td className="px-4 py-3 text-xs">{ev.registration_count}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={ev.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {ev.status === 'taken_down' ? (
                      <button
                        type="button"
                        onClick={() => restoreEvent(ev.id)}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => takedownEvent(ev.id)}
                        className="btn-danger py-1 px-2.5 text-xs"
                      >
                        Take Down
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
