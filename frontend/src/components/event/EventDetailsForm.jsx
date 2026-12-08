import { useState } from 'react';
import { Save, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage, resolveMediaUrl } from '../../api/client';
import { ImageUploadField } from '../common/UI';

const CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Meetup',
  'Webinar',
  'Cultural',
  'Sports',
  'Other',
];

export default function EventDetailsForm({ initialData, mode = 'create', onSaved }) {
  const [form, setForm] = useState({
    title: initialData?.title || '',
    slug: initialData?.slug || '',
    description: initialData?.description || '',
    category: initialData?.category || 'Conference',
    event_date: initialData?.event_date || '',
    start_time: initialData?.start_time || '10:00',
    end_time: initialData?.end_time || '17:00',
    mode: initialData?.mode || 'offline',
    venue: initialData?.venue || '',
    organizer_details: initialData?.organizer_details || '',
    contact_email: initialData?.contact_email || '',
    contact_phone: initialData?.contact_phone || '',
    banner_url: initialData?.banner_url || '',
    logo_url: initialData?.logo_url || '',
    gallery_urls: initialData?.gallery_urls || [],
    promo_video_url: initialData?.promo_video_url || '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingGallery(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await api.post('/uploads/org?folder=event_media', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploaded.push(res.data.url);
      }
      update('gallery_urls', [...form.gallery_urls, ...uploaded]);
      toast.success('Gallery image(s) added');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Gallery upload failed'));
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || undefined,
        contact_email: form.contact_email.trim() || null,
        contact_phone: form.contact_phone.trim() || null,
        promo_video_url: form.promo_video_url.trim() || null,
      };
      const res =
        mode === 'create'
          ? await api.post('/events', payload)
          : await api.put(`/events/${initialData.id}`, payload);
      toast.success(mode === 'create' ? 'Event created! Now customize your landing page.' : 'Event details updated');
      onSaved(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save event'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="card p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Basic Event Information</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Event Name *</label>
            <input
              className="input-field"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g., TechFest 2027"
              required
              minLength={3}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Public URL Slug {mode === 'create' ? '(auto-generated if blank)' : ''}
            </label>
            <div className="flex items-center">
              <span className="rounded-l-md border border-r-0 border-slate-300 bg-slate-100 px-2.5 py-2 text-xs text-slate-500">
                /event/
              </span>
              <input
                className="input-field rounded-l-none"
                value={form.slug}
                onChange={(e) => update('slug', e.target.value)}
                placeholder="techfest-2027"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Description *</label>
          <textarea
            rows={4}
            className="input-field"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Describe what attendees can expect..."
            required
            minLength={10}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Category *</label>
            <select
              className="input-field"
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Date *</label>
            <input
              type="date"
              className="input-field"
              value={form.event_date}
              onChange={(e) => update('event_date', e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Start Time *</label>
            <input
              type="time"
              className="input-field"
              value={form.start_time}
              onChange={(e) => update('start_time', e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">End Time *</label>
            <input
              type="time"
              className="input-field"
              value={form.end_time}
              onChange={(e) => update('end_time', e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Event Mode *</label>
            <select
              className="input-field"
              value={form.mode}
              onChange={(e) => update('mode', e.target.value)}
            >
              <option value="offline">Offline (In-Person)</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {form.mode === 'online' ? 'Platform / Joining Info *' : 'Venue / Location *'}
            </label>
            <input
              className="input-field"
              value={form.venue}
              onChange={(e) => update('venue', e.target.value)}
              placeholder={
                form.mode === 'online'
                  ? 'e.g., Zoom / Google Meet (link emailed after signup)'
                  : 'e.g., Main Auditorium, Innovation Block, Bengaluru'
              }
              required
            />
          </div>
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Organizer &amp; Contact Details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Contact Email</label>
            <input
              type="email"
              className="input-field"
              value={form.contact_email}
              onChange={(e) => update('contact_email', e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Contact Phone</label>
            <input
              className="input-field"
              value={form.contact_phone}
              onChange={(e) => update('contact_phone', e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Organizer Details</label>
          <textarea
            rows={2}
            className="input-field"
            value={form.organizer_details}
            onChange={(e) => update('organizer_details', e.target.value)}
            placeholder="About the organizing team or host..."
          />
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Event Media</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <ImageUploadField
            label="Event Banner"
            value={form.banner_url}
            onChange={(url) => update('banner_url', url)}
            helperText="Recommended landscape image (16:9)."
          />
          <ImageUploadField
            label="Event Logo"
            value={form.logo_url}
            onChange={(url) => update('logo_url', url)}
            helperText="Square logo shown on the event page."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 pt-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Promotional Video Link (Bonus, Optional)
            </label>
            <input
              type="url"
              className="input-field"
              placeholder="https://www.youtube.com/watch?v=..."
              value={form.promo_video_url}
              onChange={(e) => update('promo_video_url', e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Additional Gallery Images (Bonus, Optional)
            </label>
            <label className="btn-secondary cursor-pointer py-1.5 px-3 text-xs">
              <Upload className="h-3.5 w-3.5" />
              {uploadingGallery ? 'Uploading...' : 'Add Gallery Images'}
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleGalleryUpload}
                disabled={uploadingGallery}
              />
            </label>
            {form.gallery_urls.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {form.gallery_urls.map((url, idx) => (
                  <div key={idx} className="relative h-14 w-20 overflow-hidden rounded border border-slate-200">
                    <img src={resolveMediaUrl(url)} alt="Gallery" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          'gallery_urls',
                          form.gallery_urls.filter((_, i) => i !== idx)
                        )
                      }
                      className="absolute right-0.5 top-0.5 rounded bg-white/90 p-0.5 text-slate-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary px-6 py-2.5">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : mode === 'create' ? 'Create Event & Continue' : 'Save Event Details'}
        </button>
      </div>
    </form>
  );
}
