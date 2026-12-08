import { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Search, Users, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import { api, extractErrorMessage, resolveMediaUrl } from '../../api/client';
import { EmptyState, LoadingSpinner } from '../common/UI';

export default function RegistrationsTab({ event }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (categoryId) params.ticket_category_id = categoryId;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const res = await api.get(`/events/${event.id}/registrations`, { params });
      setStats(res.data.stats);
      setRegistrations(res.data.registrations);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load registrations'));
    } finally {
      setLoading(false);
    }
  }, [event.id, search, categoryId, dateFrom, dateTo]);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  const handleExportCsv = async () => {
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (categoryId) params.ticket_category_id = categoryId;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const res = await api.get(`/events/${event.id}/registrations/export`, {
        params,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${event.slug}-participants.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'CSV export failed'));
    }
  };

  const schemaMap = Object.fromEntries(
    (event.form_schema || []).map((f) => [f.id, f.label])
  );

  return (
    <div className="space-y-5">
      {/* Per-Event Stats */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card p-4">
            <div className="text-xs font-medium text-slate-500">Total Registrations</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">{stats.total_registrations}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs font-medium text-slate-500">Remaining Seats</div>
            <div className="mt-1 text-2xl font-bold text-emerald-700">{stats.remaining_seats}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs font-medium text-slate-500">By Ticket Category</div>
            <div className="mt-2 space-y-1">
              {stats.by_category.map((cat) => (
                <div key={cat.id} className="flex justify-between text-xs">
                  <span className="text-slate-700">{cat.name}</span>
                  <span className="font-medium text-slate-900">
                    {cat.registered_count} / {cat.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bonus: Registrations Over Time Chart */}
      {stats?.over_time?.length > 0 && (
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Registrations Over Time</h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.over_time}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} name="Registrations" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Search, Filter & Export Toolbar */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Participants ({registrations.length})
          </h3>
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className="input-field pl-9"
              placeholder="Search name, email, phone, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="sm:col-span-3">
            <select
              className="input-field"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">All ticket categories</option>
              {(event.ticket_categories || []).map((tc) => (
                <option key={tc.id} value={tc.id}>
                  {tc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <input
              type="date"
              className="input-field"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="From registration date"
            />
          </div>
          <div className="sm:col-span-2">
            <input
              type="date"
              className="input-field"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="To registration date"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading participants..." />
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No participants found"
          description="Try clearing your filters or share your event link to collect registrations."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Reg ID</th>
                <th className="px-4 py-3">Participant</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Registered On</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {registrations.map((reg) => (
                <tr key={reg.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-medium text-slate-800">
                    {reg.registration_code}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">
                      {reg.participant_name || 'Participant'}
                    </div>
                    <div className="text-xs text-slate-500">{reg.participant_email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {reg.participant_phone || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {reg.ticket_category_name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {new Date(reg.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedParticipant(reg)}
                      className="btn-secondary py-1 px-2.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Participant Details</h4>
                <p className="font-mono text-xs text-slate-500">
                  {selectedParticipant.registration_code} &middot; {selectedParticipant.ticket_category_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-5 space-y-3">
              {Object.entries(selectedParticipant.answers || {}).map(([key, val]) => {
                const label = schemaMap[key] || key;
                const display = Array.isArray(val)
                  ? val.join(', ')
                  : typeof val === 'boolean'
                  ? val
                    ? 'Yes'
                    : 'No'
                  : val;

                const isFileUrl = typeof val === 'string' && val.startsWith('/uploads/');
                return (
                  <div key={key} className="border-b border-slate-100 pb-2 last:border-0">
                    <div className="text-xs font-medium text-slate-500">{label}</div>
                    {isFileUrl ? (
                      <a
                        href={resolveMediaUrl(val)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-blue-600 underline"
                      >
                        View Uploaded File
                      </a>
                    ) : (
                      <div className="mt-0.5 text-sm text-slate-900">{String(display || '—')}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
