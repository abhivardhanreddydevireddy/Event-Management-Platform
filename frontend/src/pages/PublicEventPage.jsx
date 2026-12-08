import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Download, MapPin, Printer } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { api, extractErrorMessage } from '../api/client';
import { LoadingSpinner } from '../components/common/UI';
import LandingPageRenderer from '../components/builder/LandingPageRenderer';
import DynamicRegistrationForm from '../components/event/DynamicRegistrationForm';

export default function PublicEventPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const qrWrapperRef = useRef(null);

  const loadEvent = () => {
    setLoading(true);
    setErrorMsg('');
    api
      .get(`/public/events/${slug}`)
      .then((res) => setEvent(res.data))
      .catch((err) => setErrorMsg(extractErrorMessage(err, 'Event not found')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEvent();
  }, [slug]);

  const downloadQrTicket = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${confirmation.registration_code}-ticket.png`;
    link.click();
  };

  if (loading) return <LoadingSpinner label="Loading event page..." />;

  if (errorMsg || !event) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="card p-8 space-y-3">
          <h1 className="text-lg font-bold text-slate-900">Event Unavailable</h1>
          <p className="text-sm text-slate-600">{errorMsg || 'This event could not be found.'}</p>
          <div className="pt-2">
            <Link to="/" className="btn-secondary text-xs">
              Go to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (confirmation) {
    const qrPayload = JSON.stringify({
      registration_code: confirmation.registration_code,
      event: event.title,
      ticket: confirmation.ticket_category_name,
      participant: confirmation.participant_name || '',
    });

    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <div className="card p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-600" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">Registration Confirmed</h1>
              <p className="mt-1 text-sm text-slate-600">
                You are registered for <strong>{event.title}</strong>.
              </p>
            </div>
          </div>

          <div className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12 sm:items-center">
            <div className="space-y-2 text-xs sm:col-span-8">
              <div>
                <span className="text-slate-500">Registration ID</span>
                <div className="font-mono text-base font-bold text-slate-900">
                  {confirmation.registration_code}
                </div>
              </div>
              <div>
                <span className="text-slate-500">Ticket Category</span>
                <div className="font-semibold text-slate-900">
                  {confirmation.ticket_category_name} (Free)
                </div>
              </div>
              {confirmation.participant_name && (
                <div>
                  <span className="text-slate-500">Attendee</span>
                  <div className="font-medium text-slate-900">{confirmation.participant_name}</div>
                </div>
              )}
              <div className="flex flex-wrap gap-3 pt-1 text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> {event.event_date}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {event.start_time} - {event.end_time}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {event.venue}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center sm:col-span-4" ref={qrWrapperRef}>
              <div className="rounded-md border border-slate-200 bg-white p-2">
                <QRCodeCanvas value={qrPayload} size={116} includeMargin />
              </div>
              <span className="mt-1 text-[11px] text-slate-500">Scan at check-in</span>
            </div>
          </div>

          {confirmation.participant_email && (
            <p className="text-xs text-slate-500">
              {confirmation.email_sent
                ? `A confirmation email has been sent to ${confirmation.participant_email}.`
                : `Confirmation recorded for ${confirmation.participant_email}. (Local sandbox mode: email logged on server.)`}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1 print:hidden">
            <button type="button" onClick={downloadQrTicket} className="btn-primary text-xs">
              <Download className="h-3.5 w-3.5" /> Download QR Ticket
            </button>
            <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
              <Printer className="h-3.5 w-3.5" /> Print Pass
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                loadEvent();
              }}
              className="btn-secondary text-xs"
            >
              Back to Event Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <LandingPageRenderer
      event={event}
      config={event.landing_page_config}
      organization={event.organization}
      registrationSlot={
        <DynamicRegistrationForm
          event={event}
          onRegistered={(reg) => setConfirmation(reg)}
        />
      }
    />
  );
}
