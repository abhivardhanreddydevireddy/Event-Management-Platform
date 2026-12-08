import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ExternalLink, MapPin, Plus, Settings, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSpinner, StatusBadge } from '../components/common/UI';
import { useAuth } from '../context/AuthContext';

function EventRowCard({ ev }) {
  return (
    <div className="card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/events/${ev.id}`}
            className="text-sm font-semibold text-slate-900 hover:text-blue-600"
          >
            {ev.title}
          </Link>
          <StatusBadge status={ev.status} />
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
            {ev.category}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {ev.event_date} &middot; {ev.start_time} - {ev.end_time}
          </span>
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5" />
            {ev.venue}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
            <Users className="h-3.5 w-3.5" />
            {ev.total_registrations} / {ev.capacity || '∞'} registered
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {ev.status === 'published' && (
          <Link
            to={`/event/${ev.slug}`}
            target="_blank"
            className="btn-secondary py-1.5 px-3 text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Public Page
          </Link>
        )}
        <Link to={`/events/${ev.id}`} className="btn-primary py-1.5 px-3 text-xs">
          <Settings className="h-3.5 w-3.5" /> Manage
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { organization } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(extractErrorMessage(err, 'Failed to load dashboard')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading organization dashboard..." />;

  const stats = data?.stats || { total_events: 0, active_events: 0, total_registrations: 0 };
  const upcoming = data?.upcoming_events || [];
  const past = data?.past_events || [];
  const recent = data?.recent_registrations || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{organization?.name} Dashboard</h1>
          <p className="text-xs text-slate-500">
            Overview of your events, registrations, and quick actions.
          </p>
        </div>
        <Link to="/events/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Create New Event
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="text-xs font-medium text-slate-500">Total Events Created</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{stats.total_events}</div>
        </div>
        <div className="card p-5">
          <div className="text-xs font-medium text-slate-500">Active Published Events</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{stats.active_events}</div>
        </div>
        <div className="card p-5">
          <div className="text-xs font-medium text-slate-500">Total Registrations</div>
          <div className="mt-1 text-2xl font-bold text-blue-600">{stats.total_registrations}</div>
        </div>
      </div>

      {/* Upcoming Events */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Upcoming Events ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No upcoming events yet"
            description="Create your first event to build a landing page and start collecting registrations."
            action={
              <Link to="/events/new" className="btn-primary text-xs">
                <Plus className="h-3.5 w-3.5" /> Create Event
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {upcoming.map((ev) => (
              <EventRowCard key={ev.id} ev={ev} />
            ))}
          </div>
        )}
      </section>

      {/* Past Events */}
      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Past Events ({past.length})
          </h2>
          <div className="space-y-3">
            {past.map((ev) => (
              <EventRowCard key={ev.id} ev={ev} />
            ))}
          </div>
        </section>
      )}

      {/* Recent Registrations */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Recent Registrations</h2>
        {recent.length === 0 ? (
          <div className="card p-6 text-center text-sm text-slate-500">
            No registrations received yet.
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Reg ID</th>
                  <th className="px-4 py-3">Participant</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recent.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {reg.registration_code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{reg.participant_name}</div>
                      <div className="text-xs text-slate-500">{reg.participant_email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-blue-600">
                      <Link to={`/events/${reg.event_id}`} className="hover:underline">
                        {reg.event_title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{reg.ticket_category_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(reg.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
