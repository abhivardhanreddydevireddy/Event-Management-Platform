import {
  Calendar,
  Clock,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  User,
} from 'lucide-react';
import { resolveMediaUrl } from '../../api/client';

const FONT_MAP = {
  sans: 'font-sans',
  serif: 'font-serif',
  mono: 'font-mono',
};

function renderPromoVideoLink(url) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
    >
      <PlayCircle className="h-4 w-4 text-blue-600" /> Watch Promo Video
    </a>
  );
}

function SectionBlock({ section, primaryColor, cardBorder }) {
  const { type, title, content = {} } = section;

  if (type === 'about') {
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <div className="grid gap-6 md:grid-cols-12">
          <div className={content.imageUrl ? 'md:col-span-7 space-y-3' : 'md:col-span-12 space-y-3'}>
            <p className="whitespace-pre-line text-sm leading-relaxed opacity-85">
              {content.body || 'Event details coming soon.'}
            </p>
            {content.organizerNote && (
              <p className="rounded-md border px-3.5 py-2.5 text-xs opacity-80" style={{ borderColor: cardBorder }}>
                {content.organizerNote}
              </p>
            )}
          </div>
          {content.imageUrl && (
            <div className="md:col-span-5">
              <img
                src={resolveMediaUrl(content.imageUrl)}
                alt={title}
                className="h-52 w-full rounded-lg border object-cover"
                style={{ borderColor: cardBorder }}
              />
            </div>
          )}
        </div>
      </section>
    );
  }

  if (type === 'schedule') {
    const items = content.items || [];
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {items.length === 0 ? (
          <p className="text-sm opacity-65">Schedule will be announced shortly.</p>
        ) : (
          <div className="divide-y rounded-lg border" style={{ borderColor: cardBorder }}>
            {items.map((item, idx) => (
              <div key={idx} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:gap-6">
                <div className="w-36 shrink-0 text-xs font-semibold" style={{ color: primaryColor }}>
                  {item.time || 'TBA'}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="text-sm font-semibold">{item.title}</div>
                  {item.speaker && <div className="text-xs opacity-70">Speaker: {item.speaker}</div>}
                  {item.description && <p className="text-xs leading-relaxed opacity-80">{item.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (type === 'speakers') {
    const items = content.items || [];
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {items.length === 0 ? (
          <p className="text-sm opacity-65">Speakers to be announced.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((sp, idx) => (
              <div key={idx} className="rounded-lg border p-4 space-y-2.5" style={{ borderColor: cardBorder }}>
                <div className="flex items-center gap-3">
                  {sp.photoUrl ? (
                    <img
                      src={resolveMediaUrl(sp.photoUrl)}
                      alt={sp.name}
                      className="h-12 w-12 rounded-full object-cover border"
                      style={{ borderColor: cardBorder }}
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                      <User className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold">{sp.name}</div>
                    {sp.role && <div className="text-xs opacity-70">{sp.role}</div>}
                  </div>
                </div>
                {sp.bio && <p className="text-xs leading-relaxed opacity-80">{sp.bio}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (type === 'sponsors') {
    const items = content.items || [];
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {items.length === 0 ? (
          <p className="text-sm opacity-65">Sponsor details coming soon.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {items.map((sp, idx) => (
              <div key={idx} className="flex items-center gap-3 rounded-lg border p-3.5" style={{ borderColor: cardBorder }}>
                {sp.logoUrl ? (
                  <img src={resolveMediaUrl(sp.logoUrl)} alt={sp.name} className="h-10 w-10 rounded object-contain bg-white p-1 border" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded bg-slate-100 text-xs font-semibold text-slate-600">
                    {(sp.name || 'S').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{sp.name}</div>
                  {sp.tier && <div className="text-xs opacity-70">{sp.tier}</div>}
                  {sp.website && (
                    <a
                      href={sp.website}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs underline"
                      style={{ color: primaryColor }}
                    >
                      Visit website
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (type === 'venue') {
    return (
      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <div className="rounded-lg border p-4 space-y-2" style={{ borderColor: cardBorder }}>
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: primaryColor }} />
            <div>
              <div className="text-sm font-semibold">{content.venueName || 'Venue TBA'}</div>
              {content.address && <div className="text-xs opacity-75">{content.address}</div>}
            </div>
          </div>
          {content.instructions && <p className="text-xs leading-relaxed opacity-80">{content.instructions}</p>}
          {content.mapUrl && (
            <a
              href={content.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium underline"
              style={{ color: primaryColor }}
            >
              <Globe className="h-3.5 w-3.5" /> Open Map / Link
            </a>
          )}
        </div>
      </section>
    );
  }

  if (type === 'faqs') {
    const items = content.items || [];
    return (
      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {items.length === 0 ? (
          <p className="text-sm opacity-65">No FAQs added yet.</p>
        ) : (
          <div className="space-y-2.5">
            {items.map((faq, idx) => (
              <div key={idx} className="rounded-lg border p-4 space-y-1" style={{ borderColor: cardBorder }}>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <HelpCircle className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
                  <span>{faq.question}</span>
                </div>
                <p className="pl-6 text-xs leading-relaxed opacity-80">{faq.answer}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (type === 'contact') {
    return (
      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <div className="rounded-lg border p-4 space-y-2 text-sm" style={{ borderColor: cardBorder }}>
          {content.email && (
            <div className="flex items-center gap-2 text-xs">
              <Mail className="h-4 w-4" style={{ color: primaryColor }} />
              <span>{content.email}</span>
            </div>
          )}
          {content.phone && (
            <div className="flex items-center gap-2 text-xs">
              <Phone className="h-4 w-4" style={{ color: primaryColor }} />
              <span>{content.phone}</span>
            </div>
          )}
          {content.note && <p className="text-xs opacity-75 pt-1">{content.note}</p>}
        </div>
      </section>
    );
  }

  return null;
}

export default function LandingPageRenderer({
  event,
  config,
  organization,
  registrationSlot = null,
}) {
  const lp = config || event?.landing_page_config || {};
  const theme = lp.theme || {};
  const primaryColor = theme.primaryColor || '#2563eb';
  const backgroundColor = theme.backgroundColor || '#ffffff';
  const textColor = theme.textColor || '#0f172a';
  const fontClass = FONT_MAP[theme.fontFamily] || 'font-sans';
  const template = lp.template || 'classic';
  const cardBorder = 'rgba(148, 163, 184, 0.35)';

  const enabledSections = (lp.sections || []).filter((sec) => sec.enabled !== false);
  const highlights = lp.highlights || [];
  const gallery = event?.gallery_urls || [];

  return (
    <div
      className={`min-h-[400px] ${fontClass}`}
      style={{ backgroundColor, color: textColor }}
    >
      {/* Hero Section */}
      {template === 'modern' ? (
        <div className="border-b" style={{ borderColor: cardBorder }}>
          <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-12 md:items-center">
            <div className="md:col-span-7 space-y-4">
              <div className="flex items-center gap-2.5">
                {(event?.logo_url || organization?.logo_url) && (
                  <img
                    src={resolveMediaUrl(event?.logo_url || organization?.logo_url)}
                    alt="Logo"
                    className="h-9 w-9 rounded border object-cover"
                    style={{ borderColor: cardBorder }}
                  />
                )}
                <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: primaryColor }}>
                  {organization?.name || event?.category}
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {lp.heroHeading || event?.title}
              </h1>
              <p className="text-sm leading-relaxed opacity-80">
                {lp.heroSubheading || event?.description}
              </p>
              <div className="flex flex-wrap gap-3 text-xs opacity-85 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" style={{ color: primaryColor }} />
                  {event?.event_date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" style={{ color: primaryColor }} />
                  {event?.start_time} - {event?.end_time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" style={{ color: primaryColor }} />
                  {event?.venue}
                </span>
              </div>
              {renderPromoVideoLink(event?.promo_video_url)}
            </div>
            <div className="md:col-span-5">
              {event?.banner_url ? (
                <img
                  src={resolveMediaUrl(event.banner_url)}
                  alt={event.title}
                  className="h-64 w-full rounded-lg border object-cover"
                  style={{ borderColor: cardBorder }}
                />
              ) : (
                <div
                  className="flex h-56 items-center justify-center rounded-lg border text-sm font-medium opacity-60"
                  style={{ borderColor: cardBorder }}
                >
                  {event?.category || 'Event'}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : template === 'minimal' ? (
        <div className="border-b" style={{ borderColor: cardBorder }}>
          <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
              {event?.category} &middot; {event?.mode}
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {lp.heroHeading || event?.title}
            </h1>
            <p className="text-sm leading-relaxed opacity-80">
              {lp.heroSubheading || event?.description}
            </p>
            <div className="flex flex-wrap gap-4 border-t pt-4 text-xs opacity-85" style={{ borderColor: cardBorder }}>
              <span>{event?.event_date}</span>
              <span>{event?.start_time} - {event?.end_time}</span>
              <span>{event?.venue}</span>
            </div>
            {renderPromoVideoLink(event?.promo_video_url)}
          </div>
        </div>
      ) : (
        /* Classic template */
        <div className="border-b" style={{ borderColor: cardBorder }}>
          {event?.banner_url && (
            <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
              <img
                src={resolveMediaUrl(event.banner_url)}
                alt={event.title}
                className="h-56 w-full rounded-lg border object-cover sm:h-72"
                style={{ borderColor: cardBorder }}
              />
            </div>
          )}
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {(event?.logo_url || organization?.logo_url) && (
                <img
                  src={resolveMediaUrl(event?.logo_url || organization?.logo_url)}
                  alt="Event Logo"
                  className="h-8 w-8 rounded border object-cover"
                  style={{ borderColor: cardBorder }}
                />
              )}
              <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: primaryColor }}>
                {organization?.name ? `${organization.name} presents` : event?.category}
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {lp.heroHeading || event?.title}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed opacity-80">
              {lp.heroSubheading || event?.description}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs opacity-85">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" style={{ color: primaryColor }} />
                {event?.event_date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" style={{ color: primaryColor }} />
                {event?.start_time} - {event?.end_time}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" style={{ color: primaryColor }} />
                {event?.venue} ({event?.mode})
              </span>
            </div>
            {renderPromoVideoLink(event?.promo_video_url)}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className={`mx-auto px-4 py-8 sm:px-6 ${template === 'minimal' ? 'max-w-3xl' : 'max-w-5xl'}`}>
        {/* Highlights Bar */}
        {highlights.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2">
            {highlights.map((hl, idx) => (
              <span
                key={idx}
                className="rounded-md border px-3 py-1 text-xs font-medium"
                style={{ borderColor: primaryColor, color: primaryColor }}
              >
                {hl}
              </span>
            ))}
          </div>
        )}

        <div className={registrationSlot ? 'grid gap-10 lg:grid-cols-12' : 'space-y-10'}>
          <div className={registrationSlot ? 'lg:col-span-7 space-y-10' : 'space-y-10'}>
            {enabledSections.map((section) => (
              <SectionBlock
                key={section.id}
                section={section}
                primaryColor={primaryColor}
                cardBorder={cardBorder}
              />
            ))}

            {gallery.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xl font-semibold tracking-tight">Event Gallery</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {gallery.map((imgUrl, idx) => (
                    <img
                      key={idx}
                      src={resolveMediaUrl(imgUrl)}
                      alt={`Gallery ${idx + 1}`}
                      className="h-32 w-full rounded-lg border object-cover"
                      style={{ borderColor: cardBorder }}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>

          {registrationSlot && (
            <div className="lg:col-span-5">
              <div className="sticky top-20">{registrationSlot}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
