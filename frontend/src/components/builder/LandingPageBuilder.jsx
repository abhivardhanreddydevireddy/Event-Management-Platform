import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../api/client';
import { ImageUploadField } from '../common/UI';
import LandingPageRenderer from './LandingPageRenderer';

const SECTION_TEMPLATES = {
  about: { title: 'About the Event', content: { body: '', imageUrl: '', organizerNote: '' } },
  schedule: { title: 'Event Schedule', content: { items: [] } },
  speakers: { title: 'Speakers & Guests', content: { items: [] } },
  sponsors: { title: 'Sponsors', content: { items: [] } },
  venue: { title: 'Venue Details', content: { venueName: '', address: '', instructions: '', mapUrl: '' } },
  faqs: { title: 'Frequently Asked Questions', content: { items: [] } },
  contact: { title: 'Contact Information', content: { email: '', phone: '', note: '' } },
};

const COLOR_PRESETS = ['#2563eb', '#0f766e', '#dc2626', '#1e293b', '#b45309'];
const BG_PRESETS = [
  { label: 'White', bg: '#ffffff', text: '#0f172a' },
  { label: 'Warm Paper', bg: '#fafaf9', text: '#1c1917' },
  { label: 'Soft Slate', bg: '#f8fafc', text: '#0f172a' },
];

export default function LandingPageBuilder({ event, onEventUpdated }) {
  const [config, setConfig] = useState(() => structuredClone(event.landing_page_config || {}));
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newHighlight, setNewHighlight] = useState('');
  const [dragIndex, setDragIndex] = useState(null);
  const [selectedSectionId, setSelectedSectionId] = useState(
    () => event.landing_page_config?.sections?.[0]?.id || null
  );

  const sections = config.sections || [];
  const theme = config.theme || {
    primaryColor: '#2563eb',
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
    fontFamily: 'sans',
  };

  const updateTheme = (patch) => {
    setConfig((prev) => ({ ...prev, theme: { ...(prev.theme || {}), ...patch } }));
  };

  const updateSection = (secId, updater) => {
    setConfig((prev) => ({
      ...prev,
      sections: (prev.sections || []).map((sec) =>
        sec.id === secId ? updater(sec) : sec
      ),
    }));
  };

  const moveSection = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= sections.length || fromIdx === toIdx) return;
    const copy = [...sections];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setConfig((prev) => ({ ...prev, sections: copy }));
  };

  const addSection = (type) => {
    const template = SECTION_TEMPLATES[type];
    const newSec = {
      id: `sec-${type}-${Date.now()}`,
      type,
      title: template.title,
      enabled: true,
      content: structuredClone(template.content),
    };
    setConfig((prev) => ({ ...prev, sections: [...(prev.sections || []), newSec] }));
    setSelectedSectionId(newSec.id);
  };

  const removeSection = (secId) => {
    const remaining = sections.filter((s) => s.id !== secId);
    setConfig((prev) => ({ ...prev, sections: remaining }));
    if (selectedSectionId === secId) {
      setSelectedSectionId(remaining[0]?.id || null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/events/${event.id}/landing-page`, {
        landing_page_config: config,
      });
      onEventUpdated(res.data);
      toast.success('Landing page saved');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save landing page'));
    } finally {
      setSaving(false);
    }
  };

  const activeSection = sections.find((s) => s.id === selectedSectionId) || sections[0];

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Landing Page Builder</h2>
          <p className="text-xs text-slate-500">
            Customize template, colors, fonts, and drag or click arrows to reorder sections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className="btn-secondary"
          >
            {previewMode ? (
              <>
                <Pencil className="h-4 w-4" /> Back to Editor
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" /> Preview Page
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary"
          >
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {previewMode ? (
        <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2 text-xs text-slate-600">
            <span>Live Preview Mode (before publishing)</span>
            <span>Template: {config.template || 'classic'}</span>
          </div>
          <LandingPageRenderer event={event} config={config} />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Column: Theme, Hero, Sections List */}
          <div className="space-y-4 lg:col-span-5">
            {/* Template & Appearance */}
            <div className="card p-4 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Layout &amp; Appearance</h3>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">Template</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'classic', label: 'Classic' },
                    { id: 'modern', label: 'Modern Split' },
                    { id: 'minimal', label: 'Minimal' },
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, template: tpl.id }))}
                      className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                        (config.template || 'classic') === tpl.id
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Accent Color</label>
                  <div className="flex items-center gap-1.5">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateTheme({ primaryColor: c })}
                        className={`h-6 w-6 rounded-full border-2 ${
                          theme.primaryColor === c ? 'border-slate-900 scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    ))}
                    <input
                      type="color"
                      value={theme.primaryColor || '#2563eb'}
                      onChange={(e) => updateTheme({ primaryColor: e.target.value })}
                      className="h-6 w-7 cursor-pointer rounded border border-slate-300 bg-white p-0"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Font Style</label>
                  <select
                    className="input-field py-1.5"
                    value={theme.fontFamily || 'sans'}
                    onChange={(e) => updateTheme({ fontFamily: e.target.value })}
                  >
                    <option value="sans">Clean Sans (Inter)</option>
                    <option value="serif">Editorial Serif (Georgia)</option>
                    <option value="mono">Technical Mono</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Page Background</label>
                <div className="flex flex-wrap gap-2">
                  {BG_PRESETS.map((preset) => (
                    <button
                      key={preset.bg}
                      type="button"
                      onClick={() =>
                        updateTheme({ backgroundColor: preset.bg, textColor: preset.text })
                      }
                      className={`rounded border px-2.5 py-1 text-xs ${
                        theme.backgroundColor === preset.bg
                          ? 'border-blue-600 font-medium text-blue-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Hero Heading & Highlights */}
            <div className="card p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Hero Header &amp; Highlights</h3>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Page Heading</label>
                <input
                  className="input-field"
                  value={config.heroHeading || ''}
                  onChange={(e) => setConfig((prev) => ({ ...prev, heroHeading: e.target.value }))}
                  placeholder={event.title}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Subheading / Summary</label>
                <textarea
                  rows={2}
                  className="input-field"
                  value={config.heroSubheading || ''}
                  onChange={(e) => setConfig((prev) => ({ ...prev, heroSubheading: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Highlights</label>
                <div className="flex gap-2">
                  <input
                    className="input-field"
                    value={newHighlight}
                    onChange={(e) => setNewHighlight(e.target.value)}
                    placeholder="e.g., Free Lunch & Swag"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newHighlight.trim()) {
                        e.preventDefault();
                        setConfig((prev) => ({
                          ...prev,
                          highlights: [...(prev.highlights || []), newHighlight.trim()],
                        }));
                        setNewHighlight('');
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn-secondary shrink-0 px-3"
                    onClick={() => {
                      if (!newHighlight.trim()) return;
                      setConfig((prev) => ({
                        ...prev,
                        highlights: [...(prev.highlights || []), newHighlight.trim()],
                      }));
                      setNewHighlight('');
                    }}
                  >
                    Add
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(config.highlights || []).map((hl, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700"
                    >
                      {hl}
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            highlights: prev.highlights.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Sections Order & Controls */}
            <div className="card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Page Sections</h3>
                <select
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
                  value=""
                  onChange={(e) => {
                    if (e.target.value) addSection(e.target.value);
                  }}
                >
                  <option value="">+ Add section...</option>
                  <option value="about">About the Event</option>
                  <option value="schedule">Event Schedule</option>
                  <option value="speakers">Speakers / Guests</option>
                  <option value="sponsors">Sponsors</option>
                  <option value="venue">Venue Details</option>
                  <option value="faqs">FAQs</option>
                  <option value="contact">Contact Information</option>
                </select>
              </div>

              <p className="text-xs text-slate-500">Drag rows or use arrows to reorder sections.</p>

              <div className="space-y-2">
                {sections.map((sec, idx) => {
                  const isSelected = activeSection?.id === sec.id;
                  return (
                    <div
                      key={sec.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null) {
                          moveSection(dragIndex, idx);
                          setDragIndex(null);
                        }
                      }}
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-md border px-2.5 py-2 text-xs transition-colors ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="h-4 w-4 shrink-0 text-slate-400 cursor-grab" />
                        <span className={`truncate font-medium ${sec.enabled === false ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {sec.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, idx - 1)}
                          className="rounded p-1 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sections.length - 1}
                          onClick={() => moveSection(idx, idx + 1)}
                          className="rounded p-1 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(sec.id, (s) => ({ ...s, enabled: s.enabled === false }))
                          }
                          className="rounded p-1 text-slate-500 hover:bg-slate-200/70"
                          title={sec.enabled === false ? 'Show section' : 'Hide section'}
                        >
                          {sec.enabled === false ? (
                            <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(sec.id)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Delete section"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Active Section Content Editor */}
          <div className="lg:col-span-7">
            {activeSection ? (
              <SectionContentEditor
                section={activeSection}
                onChange={(updater) => updateSection(activeSection.id, updater)}
              />
            ) : (
              <div className="card p-8 text-center text-sm text-slate-500">
                Select or add a section on the left to edit its content.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SectionContentEditor({ section, onChange }) {
  const content = section.content || {};
  const setContent = (patch) =>
    onChange((s) => ({ ...s, content: { ...(s.content || {}), ...patch } }));

  return (
    <div className="card p-5 space-y-5">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <span className="text-xs font-medium uppercase tracking-wide text-blue-600">
            Editing {section.type} section
          </span>
          <h3 className="text-base font-semibold text-slate-900">{section.title}</h3>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={section.enabled !== false}
            onChange={(e) => onChange((s) => ({ ...s, enabled: e.target.checked }))}
          />
          Visible on public page
        </label>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-700">Section Heading</label>
        <input
          className="input-field"
          value={section.title}
          onChange={(e) => onChange((s) => ({ ...s, title: e.target.value }))}
        />
      </div>

      {section.type === 'about' && (
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">About Description</label>
            <textarea
              rows={5}
              className="input-field"
              value={content.body || ''}
              onChange={(e) => setContent({ body: e.target.value })}
              placeholder="Tell visitors what makes this event special..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Organizer Highlight Note (Optional)</label>
            <input
              className="input-field"
              value={content.organizerNote || ''}
              onChange={(e) => setContent({ organizerNote: e.target.value })}
            />
          </div>
          <ImageUploadField
            label="Section Image (Optional)"
            value={content.imageUrl || ''}
            onChange={(url) => setContent({ imageUrl: url })}
          />
        </div>
      )}

      {section.type === 'schedule' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">Agenda / Schedule Items</span>
            <button
              type="button"
              onClick={() =>
                setContent({
                  items: [
                    ...(content.items || []),
                    { time: '10:00 - 11:00', title: '', speaker: '', description: '' },
                  ],
                })
              }
              className="btn-secondary py-1 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Slot
            </button>
          </div>
          {(content.items || []).map((item, idx) => (
            <div key={idx} className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  className="input-field"
                  placeholder="Time (e.g. 10:00 - 11:00)"
                  value={item.time || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...item, time: e.target.value };
                    setContent({ items: next });
                  }}
                />
                <input
                  className="input-field sm:col-span-2"
                  placeholder="Session title"
                  value={item.title || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...item, title: e.target.value };
                    setContent({ items: next });
                  }}
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  className="input-field"
                  placeholder="Speaker (optional)"
                  value={item.speaker || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...item, speaker: e.target.value };
                    setContent({ items: next });
                  }}
                />
                <div className="flex gap-2">
                  <input
                    className="input-field"
                    placeholder="Short description"
                    value={item.description || ''}
                    onChange={(e) => {
                      const next = [...content.items];
                      next[idx] = { ...item, description: e.target.value };
                      setContent({ items: next });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setContent({ items: content.items.filter((_, i) => i !== idx) })
                    }
                    className="btn-danger px-2.5"
                    title="Remove slot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {section.type === 'speakers' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">Speakers / Guests</span>
            <button
              type="button"
              onClick={() =>
                setContent({
                  items: [
                    ...(content.items || []),
                    { name: '', role: '', bio: '', photoUrl: '' },
                  ],
                })
              }
              className="btn-secondary py-1 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Speaker
            </button>
          </div>
          {(content.items || []).map((sp, idx) => (
            <div key={idx} className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2.5">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  className="input-field"
                  placeholder="Speaker name"
                  value={sp.name || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...sp, name: e.target.value };
                    setContent({ items: next });
                  }}
                />
                <input
                  className="input-field"
                  placeholder="Role / Company"
                  value={sp.role || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...sp, role: e.target.value };
                    setContent({ items: next });
                  }}
                />
              </div>
              <textarea
                rows={2}
                className="input-field"
                placeholder="Short bio"
                value={sp.bio || ''}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...sp, bio: e.target.value };
                  setContent({ items: next });
                }}
              />
              <div className="flex items-center justify-between gap-3">
                <ImageUploadField
                  value={sp.photoUrl || ''}
                  onChange={(url) => {
                    const next = [...content.items];
                    next[idx] = { ...sp, photoUrl: url };
                    setContent({ items: next });
                  }}
                />
                <button
                  type="button"
                  onClick={() => setContent({ items: content.items.filter((_, i) => i !== idx) })}
                  className="btn-danger px-2.5 py-1.5 text-xs"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section.type === 'sponsors' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">Sponsors</span>
            <button
              type="button"
              onClick={() =>
                setContent({
                  items: [
                    ...(content.items || []),
                    { name: '', tier: 'Sponsor', website: '', logoUrl: '' },
                  ],
                })
              }
              className="btn-secondary py-1 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Sponsor
            </button>
          </div>
          {(content.items || []).map((sp, idx) => (
            <div key={idx} className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2.5">
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  className="input-field"
                  placeholder="Sponsor name"
                  value={sp.name || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...sp, name: e.target.value };
                    setContent({ items: next });
                  }}
                />
                <input
                  className="input-field"
                  placeholder="Tier (e.g. Gold)"
                  value={sp.tier || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...sp, tier: e.target.value };
                    setContent({ items: next });
                  }}
                />
                <input
                  className="input-field"
                  placeholder="Website URL"
                  value={sp.website || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...sp, website: e.target.value };
                    setContent({ items: next });
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <ImageUploadField
                  value={sp.logoUrl || ''}
                  onChange={(url) => {
                    const next = [...content.items];
                    next[idx] = { ...sp, logoUrl: url };
                    setContent({ items: next });
                  }}
                />
                <button
                  type="button"
                  onClick={() => setContent({ items: content.items.filter((_, i) => i !== idx) })}
                  className="btn-danger px-2.5 py-1.5 text-xs"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section.type === 'venue' && (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Venue / Platform Name</label>
            <input
              className="input-field"
              value={content.venueName || ''}
              onChange={(e) => setContent({ venueName: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Full Address / Meeting Info</label>
            <input
              className="input-field"
              value={content.address || ''}
              onChange={(e) => setContent({ address: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Entry / Joining Instructions</label>
            <textarea
              rows={2}
              className="input-field"
              value={content.instructions || ''}
              onChange={(e) => setContent({ instructions: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Google Maps / Meeting Link (Optional)</label>
            <input
              className="input-field"
              placeholder="https://maps.google.com/..."
              value={content.mapUrl || ''}
              onChange={(e) => setContent({ mapUrl: e.target.value })}
            />
          </div>
        </div>
      )}

      {section.type === 'faqs' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">Questions &amp; Answers</span>
            <button
              type="button"
              onClick={() =>
                setContent({ items: [...(content.items || []), { question: '', answer: '' }] })
              }
              className="btn-secondary py-1 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add FAQ
            </button>
          </div>
          {(content.items || []).map((faq, idx) => (
            <div key={idx} className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex gap-2">
                <input
                  className="input-field"
                  placeholder="Question"
                  value={faq.question || ''}
                  onChange={(e) => {
                    const next = [...content.items];
                    next[idx] = { ...faq, question: e.target.value };
                    setContent({ items: next });
                  }}
                />
                <button
                  type="button"
                  onClick={() => setContent({ items: content.items.filter((_, i) => i !== idx) })}
                  className="btn-danger px-2.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                className="input-field"
                placeholder="Answer"
                value={faq.answer || ''}
                onChange={(e) => {
                  const next = [...content.items];
                  next[idx] = { ...faq, answer: e.target.value };
                  setContent({ items: next });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {section.type === 'contact' && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Contact Email</label>
              <input
                className="input-field"
                value={content.email || ''}
                onChange={(e) => setContent({ email: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Contact Phone</label>
              <input
                className="input-field"
                value={content.phone || ''}
                onChange={(e) => setContent({ phone: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Additional Contact Note</label>
            <textarea
              rows={2}
              className="input-field"
              value={content.note || ''}
              onChange={(e) => setContent({ note: e.target.value })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
