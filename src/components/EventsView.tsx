import { useState } from 'react';
import { Calendar, Check, Download, MapPin, Plus, Video } from 'lucide-react';
import { CommunityItem, EventItem, UserProfile } from '../types';
import { apiFetch } from '../lib/api';
import { CoverImage } from './Avatar';

interface EventsViewProps {
  events: EventItem[];
  communities: CommunityItem[];
  currentUser: UserProfile | null;
  onRequireAuth: () => void;
  onOpenCommunity: (communityId: number) => void;
  onRefresh: () => Promise<void>;
}

function downloadCalendarIcs(ev: EventItem) {
  const start = new Date(ev.eventDate);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Careerfold//Careerfold Meet//EN',
    'BEGIN:VEVENT',
    `UID:careerfold-event-${ev.id}@careerfold.app`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${ev.title}`,
    `DESCRIPTION:${ev.description.replace(/\n/g, ' ')}`,
    `LOCATION:${ev.venueOrLink}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `careerfold-event-${ev.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function EventsView({
  events,
  communities,
  currentUser,
  onRequireAuth,
  onOpenCommunity,
  onRefresh,
}: EventsViewProps) {
  const [filter, setFilter] = useState<'all' | 'online' | 'physical' | 'going'>('all');
  const [showCreate, setShowCreate] = useState(false);

  const joinedCommunities = communities.filter((c) => c.membership?.status === 'approved');
  const [communityId, setCommunityId] = useState<number>(
    joinedCommunities[0]?.id || communities[0]?.id || 0
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState('Workshop');
  const [attendanceMode, setAttendanceMode] = useState<'online' | 'physical'>('online');
  const [venueOrLink, setVenueOrLink] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [attendeeLimit, setAttendeeLimit] = useState('60');
  const [error, setError] = useState<string | null>(null);

  const handleRsvp = async (eventId: number, status: 'going' | 'interested' | 'cancel') => {
    if (!currentUser) return onRequireAuth();
    await apiFetch(`/api/events/${eventId}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    await onRefresh();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return onRequireAuth();
    setError(null);
    try {
      await apiFetch('/api/events', {
        method: 'POST',
        body: JSON.stringify({
          communityId,
          title,
          description,
          eventType,
          attendanceMode,
          venueOrLink,
          eventDate,
          attendeeLimit: Number(attendeeLimit) || 60,
        }),
      });
      setShowCreate(false);
      setTitle('');
      setDescription('');
      setVenueOrLink('');
      setEventDate('');
      await onRefresh();
    } catch (err: any) {
      setError(err.message || 'Could not publish event.');
    }
  };

  const filtered = events.filter((ev) => {
    if (filter === 'online') return ev.attendanceMode === 'online';
    if (filter === 'physical') return ev.attendanceMode === 'physical';
    if (filter === 'going') return ev.myStatus === 'going' || ev.myStatus === 'interested';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1324] dark:text-white">
            Careerfold Meet &amp; Events
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Workshops, study sessions, and live networking across your communities.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (currentUser ? setShowCreate((s) => !s) : onRequireAuth())}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Host Event
        </button>
      </div>

      {/* Filter Bar */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
        {(
          [
            { id: 'all', label: 'All Events' },
            { id: 'online', label: 'Online' },
            { id: 'physical', label: 'In-Person' },
            { id: 'going', label: 'My RSVPs' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.id
                ? 'bg-white dark:bg-[#111827] text-[#0B1324] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display font-bold text-base text-[#0B1324] dark:text-white">
            Create Community Event
          </h2>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Host Community</label>
              <select
                value={communityId}
                onChange={(e) => setCommunityId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {(joinedCommunities.length > 0 ? joinedCommunities : communities).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Event Type</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="Workshop">Workshop</option>
                <option value="Webinar">Online Webinar</option>
                <option value="Networking">Networking</option>
                <option value="Study Session">Study Session</option>
                <option value="Meetup">Community Meetup</option>
                <option value="Competition">Competition</option>
              </select>
            </div>
          </div>

          <input
            type="text"
            required
            placeholder="Event title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Format</label>
              <select
                value={attendanceMode}
                onChange={(e) => setAttendanceMode(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="online">Online</option>
                <option value="physical">In-Person</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Capacity</label>
              <input
                type="number"
                min={5}
                value={attendeeLimit}
                onChange={(e) => setAttendeeLimit(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>

          <input
            type="text"
            required
            placeholder={
              attendanceMode === 'online'
                ? 'Meeting link (e.g. https://meet.careerfold.app/...)'
                : 'Physical venue address'
            }
            value={venueOrLink}
            onChange={(e) => setVenueOrLink(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />

          <textarea
            rows={3}
            required
            placeholder="Agenda and what attendees should bring..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-xs text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              Publish Event
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
          No events match this filter yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((ev) => (
            <article
              key={ev.id}
              className="group bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <CoverImage src={ev.bannerUrl} alt={ev.title} className="h-40 w-full" />
                <div className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-[#1D4ED8]">{ev.eventType}</span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onOpenCommunity(ev.community.id)}
                      className="hover:underline cursor-pointer"
                    >
                      {ev.community.name}
                    </button>
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#0B1324] dark:text-white leading-snug">
                    {ev.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ev.description}
                  </p>
                  <div className="pt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>
                        {new Date(ev.eventDate).toLocaleString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {ev.attendanceMode === 'online' ? (
                        <Video className="w-3.5 h-3.5 text-[#059669]" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-[#059669]" />
                      )}
                      <span className="truncate">{ev.venueOrLink}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500 tabular-nums">
                  {ev.goingCount} / {ev.attendeeLimit} going
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadCalendarIcs(ev)}
                    title="Add to calendar"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleRsvp(ev.id, ev.myStatus === 'interested' ? 'cancel' : 'interested')
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                      ev.myStatus === 'interested'
                        ? 'border-[#1D4ED8] text-[#1D4ED8] bg-[#1D4ED8]/8'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Interested
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRsvp(ev.id, ev.myStatus === 'going' ? 'cancel' : 'going')}
                    className={`inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      ev.myStatus === 'going'
                        ? 'bg-[#059669] text-white'
                        : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                    }`}
                  >
                    {ev.myStatus === 'going' && <Check className="w-3.5 h-3.5" />}
                    <span>{ev.myStatus === 'going' ? 'Going' : 'RSVP Going'}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
