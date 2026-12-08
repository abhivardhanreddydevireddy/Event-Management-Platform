import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import EventDetailsForm from '../components/event/EventDetailsForm';

export default function EventCreatePage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/dashboard"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-xl font-bold text-slate-900">Create New Event</h1>
          <p className="text-xs text-slate-500">
            Step 1 of 4: Enter basic details, then customize your landing page, registration form, and tickets.
          </p>
        </div>
      </div>

      <EventDetailsForm
        mode="create"
        onSaved={(createdEvent) => navigate(`/events/${createdEvent.id}?tab=landing`)}
      />
    </div>
  );
}
