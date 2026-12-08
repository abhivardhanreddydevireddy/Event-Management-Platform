import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, CheckSquare, FileText, Layout, Ticket, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { organization } = useAuth();

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl space-y-5">
          <div className="inline-block rounded-md border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
            Free Event Management &amp; Registration Platform
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Publish event pages, collect registrations, and manage attendees in one place.
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Organizations sign up, build custom no-code landing pages, design dynamic registration
            forms, set free ticket categories, and track every attendee from a private dashboard.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {organization ? (
              <Link to="/dashboard" className="btn-primary px-5 py-2.5">
                Go to Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/signup" className="btn-primary px-5 py-2.5">
                  Create Organization Account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/login" className="btn-secondary px-5 py-2.5">
                  Organization Login
                </Link>
              </>
            )}
            <Link to="/event/techfest-2027" className="btn-secondary px-4 py-2.5">
              View Sample Public Event
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Layout,
              title: 'No-Code Landing Page Builder',
              desc: 'Pick a layout, customize colors and fonts, add/reorder sections, and preview before publishing.',
            },
            {
              icon: CheckSquare,
              title: 'Dynamic Registration Forms',
              desc: 'Add text, email, phone, dropdown, radio, checkbox, date, or file fields with validation.',
            },
            {
              icon: Ticket,
              title: 'Free Ticket Categories',
              desc: 'Set per-tier seat limits, event capacity, and registration start/end deadlines.',
            },
            {
              icon: Calendar,
              title: 'Readable Public Links',
              desc: 'Publish clean links like /event/techfest-2027 that anyone can open without logging in.',
            },
            {
              icon: Users,
              title: 'Participant Management',
              desc: 'Search attendees by name, email, or phone, filter by ticket or date, and inspect full answers.',
            },
            {
              icon: FileText,
              title: 'CSV Export & QR Passes',
              desc: 'Download filtered attendee lists as CSV and issue unique registration IDs with QR tickets.',
            },
          ].map((item) => (
            <div key={item.title} className="card p-5 space-y-2">
              <item.icon className="h-5 w-5 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
              <p className="text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
