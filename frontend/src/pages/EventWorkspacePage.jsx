import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../api/client';
import { LoadingSpinner, StatusBadge } from '../components/common/UI';
import EventDetailsForm from '../components/event/EventDetailsForm';
import LandingPageBuilder from '../components/builder/LandingPageBuilder';
import FormBuilder from '../components/builder/FormBuilder';
import TicketManager from '../components/builder/TicketManager';
import RegistrationsTab from '../components/event/RegistrationsTab';

const TABS = [
  { id: 'details', label: '1. Event Details' },
  { id: 'landing', label: '2. Landing Page' },
  { id: 'form', label: '3. Registration Form' },
  { id: 'tickets', label: '4. Tickets & Capacity' },
  { id: 'participants', label: '5. Participants & Stats' },
];

const NEXT_TAB = {
  details: 'landing',
  landing: 'form',
  form: 'tickets',
  tickets: 'participants',
};

export default function EventWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === tabParam) ? tabParam : 'details';

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch((err) => {
        toast.error(extractErrorMessage(err, 'Unable to load event'));
        navigate('/dashboard');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const switchTab = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  const handleStepSaved = (updatedEvent, currentTabId) => {
    setEvent(updatedEvent);
    const nextTab = NEXT_TAB[currentTabId];
    if (nextTab) {
      setSearchParams({ tab: nextTab });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const runAction = async (endpoint, successMsg) => {
    setActing(true);
    try {
      const res = await api.post(`/events/${event.id}/${endpoint}`);
      setEvent(res.data);
      toast.success(successMsg);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Action failed'));
    } finally {
      setActing(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete "${event.title}" and all its registrations?`)) {
      return;
    }
    setActing(true);
    try {
      await api.delete(`/events/${event.id}`);
      toast.success('Event deleted');
      navigate('/dashboard');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete event'));
      setActing(false);
    }
  };

  if (loading || !event) return <LoadingSpinner label="Loading event workspace..." />;

  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  const copyPublicUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('Public link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-5">
      {/* Header Bar */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900">{event.title}</h1>
              <StatusBadge status={event.status} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Public URL:</span>
              <code className="rounded bg-slate-100 px-2 py-0.5 text-slate-800">
                /event/{event.slug}
              </code>
              <button
                type="button"
                onClick={copyPublicUrl}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              {event.status !== 'draft' && event.status !== 'taken_down' && (
                <Link
                  to={`/event/${event.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> Open Public Page
                </Link>
              )}
            </div>
          </div>

          {/* Lifecycle Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {event.status === 'published' ? (
              <>
                <button
                  type="button"
                  disabled={acting}
                  onClick={() => runAction('unpublish', 'Event moved back to draft')}
                  className="btn-secondary text-xs"
                >
                  <Lock className="h-3.5 w-3.5" /> Unpublish
                </button>
                <button
                  type="button"
                  disabled={acting}
                  onClick={() => runAction('close', 'Registrations closed')}
                  className="btn-secondary text-xs"
                >
                  Close Registrations
                </button>
              </>
            ) : event.status !== 'taken_down' ? (
              <button
                type="button"
                disabled={acting}
                onClick={() => runAction('publish', 'Event published! Public link is live.')}
                className="btn-primary text-xs"
              >
                <Globe className="h-3.5 w-3.5" /> Publish Event
              </button>
            ) : null}

            {event.status !== 'cancelled' && event.status !== 'taken_down' && (
              <button
                type="button"
                disabled={acting}
                onClick={() => {
                  if (window.confirm('Mark this event as cancelled?')) {
                    runAction('cancel', 'Event cancelled');
                  }
                }}
                className="btn-secondary text-xs text-amber-700"
              >
                <Ban className="h-3.5 w-3.5" /> Cancel Event
              </button>
            )}

            <button
              type="button"
              disabled={acting}
              onClick={handleDelete}
              className="btn-danger text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        </div>

        {event.status === 'taken_down' && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            <strong>Taken down by Platform Admin:</strong> {event.takedown_reason || 'Policy violation.'}
          </div>
        )}

        {/* Step Navigation Tabs */}
        <div className="flex gap-1 overflow-x-auto border-t border-slate-200 pt-3">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchTab(tab.id)}
              className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Body */}
      {activeTab === 'details' && (
        <EventDetailsForm
          initialData={event}
          mode="edit"
          onSaved={(updated) => handleStepSaved(updated, 'details')}
        />
      )}

      {activeTab === 'landing' && (
        <LandingPageBuilder
          event={event}
          onEventUpdated={(updated) => handleStepSaved(updated, 'landing')}
        />
      )}

      {activeTab === 'form' && (
        <FormBuilder
          event={event}
          onEventUpdated={(updated) => handleStepSaved(updated, 'form')}
        />
      )}

      {activeTab === 'tickets' && (
        <TicketManager
          event={event}
          onEventUpdated={(updated) => handleStepSaved(updated, 'tickets')}
        />
      )}

      {activeTab === 'participants' && <RegistrationsTab event={event} />}
    </div>
  );
}
