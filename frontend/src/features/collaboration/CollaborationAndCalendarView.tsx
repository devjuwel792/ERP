import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { FC, ReactNode, FormEvent, ChangeEvent } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

// ─── Types ───────────────────────────────────────────────────────────────────

type NoticePriority = 'Important' | 'General' | 'Urgent';
type NoticeAudience = 'All Staff' | 'Department' | 'Branch';

interface Notice {
  id: string;
  title: string;
  body: string;
  priority: NoticePriority;
  author: string;
  date: string;
  audience: NoticeAudience;
}

type EventRoom = 'Boardroom A' | 'Boardroom B' | 'Boardroom C';

interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  time: string;
  room: EventRoom;
  attendees: string;
}

interface MeetingRoom {
  name: EventRoom;
  capacity: number;
  booking: string;
  status: 'Available' | 'Booked';
}

type NotifChannel = 'In-App' | 'SMS' | 'Email';
type NotifStatus = 'Delivered' | 'Failed' | 'Pending';

interface NotifLog {
  id: string;
  recipient: string;
  channel: NotifChannel;
  message: string;
  sentAt: string;
  status: NotifStatus;
}

// ─── Seed Data ───────────────────────────────────────────────────────────────

const today = new Date();
const fmtDate = (d: Date) => d.toISOString().slice(0, 10);

const INITIAL_NOTICES: Notice[] = [
  {
    id: 'n1',
    title: 'Q4 Strategy & Cloud Migration Milestone',
    body: 'All branches successfully migrated to Dapper Clean Architecture and PowerSync Local-first SQLite. System latency benchmarked at < 50ms across all POS terminals. Next review: Dec 1st.',
    priority: 'Important',
    author: 'Management Directorate',
    date: fmtDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3)),
    audience: 'All Staff',
  },
  {
    id: 'n2',
    title: 'Annual Compliance Training — Mandatory Attendance',
    body: 'All employees must complete the annual AML & Data Privacy compliance training by November 30th. Access the LMS portal from the HR module. Certificate required for performance review.',
    priority: 'Urgent',
    author: 'HR Department',
    date: fmtDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)),
    audience: 'All Staff',
  },
  {
    id: 'n3',
    title: 'Office Wi-Fi Maintenance — Gulshan HQ',
    body: 'Scheduled network maintenance on Saturday 02:00–06:00 AM. VPN and remote desktop will be unavailable during this window. Plan your work accordingly.',
    priority: 'General',
    author: 'IT Infrastructure',
    date: fmtDate(today),
    audience: 'Branch',
  },
];

const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: 'e1',
    date: fmtDate(new Date(today.getFullYear(), today.getMonth(), 5)),
    title: 'Board Strategy Meeting',
    time: '10:00',
    room: 'Boardroom A',
    attendees: 'CEO, CFO, CTO, Department Heads',
  },
  {
    id: 'e2',
    date: fmtDate(today),
    title: 'Q4 Budget Review',
    time: '14:00',
    room: 'Boardroom B',
    attendees: 'Finance Team',
  },
  {
    id: 'e3',
    date: fmtDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3)),
    title: 'Product Roadmap Sync',
    time: '11:30',
    room: 'Boardroom C',
    attendees: 'Engineering, Design, PM',
  },
];

const MEETING_ROOMS: MeetingRoom[] = [
  { name: 'Boardroom A', capacity: 20, booking: '10:00 – 12:00', status: 'Booked' },
  { name: 'Boardroom B', capacity: 12, booking: '14:00 – 15:30', status: 'Booked' },
  { name: 'Boardroom C', capacity: 8, booking: '—', status: 'Available' },
];

const INITIAL_NOTIF_LOG: NotifLog[] = [
  { id: 'nl1', recipient: 'All Staff (248)', channel: 'In-App', message: 'Q4 Strategy notice published — please review immediately.', sentAt: '2026-11-13 09:00', status: 'Delivered' },
  { id: 'nl2', recipient: 'HR Dept (32)', channel: 'Email', message: 'Reminder: Compliance training deadline is November 30th.', sentAt: '2026-11-12 14:30', status: 'Delivered' },
  { id: 'nl3', recipient: 'Farida Hossain', channel: 'SMS', message: 'Your leave request for Nov 20–22 has been approved.', sentAt: '2026-11-11 11:15', status: 'Delivered' },
  { id: 'nl4', recipient: 'Finance Team (18)', channel: 'Email', message: 'Monthly P&L report is ready for review in the Finance module.', sentAt: '2026-11-10 08:00', status: 'Failed' },
  { id: 'nl5', recipient: 'Tanvir Ahmed', channel: 'In-App', message: 'Invoice #INV-2026-0892 is overdue. Immediate action required.', sentAt: '2026-11-09 16:45', status: 'Delivered' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

const priorityStyle: Record<NoticePriority, string> = {
  Urgent: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  Important: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  General: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

const statusStyle: Record<string, string> = {
  Delivered: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  Failed: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  Pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  Available: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  Booked: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
};

// ─── Toast ────────────────────────────────────────────────────────────────────

interface ToastProps { message: string; }
const Toast: FC<ToastProps> = ({ message }) => (
  <div className="fixed bottom-6 right-6 z-[200] flex items-center gap-3 bg-slate-900 dark:bg-slate-700 text-white text-xs px-4 py-3 rounded-xl shadow-2xl border border-slate-700 animate-pulse">
    <span>✅</span> {message}
  </div>
);

// ─── Modal Wrapper ────────────────────────────────────────────────────────────

interface ModalProps { title: string; onClose: () => void; children: ReactNode; }
const Modal: FC<ModalProps> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg">
      <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-700">
        <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">{title}</h4>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg leading-none">✕</button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>
);

// ─── Form Field ───────────────────────────────────────────────────────────────

const fieldClass = 'w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500';
const labelClass = 'block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1';

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 1 — NOTICE BOARD
// ═══════════════════════════════════════════════════════════════════════════════

const NoticeBoardTab: FC = () => {
  const { t } = useTranslation();
  const [notices, setNotices] = useState<Notice[]>(INITIAL_NOTICES);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({ title: '', body: '', priority: 'General' as NoticePriority, audience: 'All Staff' as NoticeAudience });

  const filtered = useMemo(
    () => notices.filter(n => n.title.toLowerCase().includes(search.toLowerCase())),
    [notices, search],
  );

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return;
    const notice: Notice = {
      id: uid(),
      title: form.title,
      body: form.body,
      priority: form.priority,
      author: 'Current User',
      date: fmtDate(today),
      audience: form.audience,
    };
    setNotices(prev => [notice, ...prev]);
    setForm({ title: '', body: '', priority: 'General', audience: 'All Staff' });
    setShowModal(false);
    setToast(t('Notice published successfully'));
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast} />}

      {/* Top bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
        <input
          type="text"
          placeholder={t('Search notices…')}
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-64"
        />
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shrink-0"
        >
          + {t('Publish Notice')}
        </button>
      </div>

      {/* Notice cards */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-8">{t('No notices found.')}</p>
        )}
        {filtered.map(n => (
          <div
            key={n.id}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-2 shadow-xs hover:shadow-md transition"
          >
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide ${priorityStyle[n.priority]}`}>
                  {n.priority}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-medium">
                  {n.audience}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">{n.date}</span>
            </div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">{n.title}</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">{n.body}</p>
            <div className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-700">
              <span>👤</span>
              <span>{n.author}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Publish Modal */}
      {showModal && (
        <Modal title={t('Publish Notice')} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelClass}>{t('Title')}</label>
              <input name="title" value={form.title} onChange={handleChange} required className={fieldClass} placeholder={t('Notice title…')} />
            </div>
            <div>
              <label className={labelClass}>{t('Body')}</label>
              <textarea name="body" value={form.body} onChange={handleChange} required className={`${fieldClass} h-28 resize-none`} placeholder={t('Write notice body…')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>{t('Priority')}</label>
                <select name="priority" value={form.priority} onChange={handleChange} className={fieldClass}>
                  <option value="General">General</option>
                  <option value="Important">Important</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>{t('Audience')}</label>
                <select name="audience" value={form.audience} onChange={handleChange} className={fieldClass}>
                  <option value="All Staff">All Staff</option>
                  <option value="Department">Department</option>
                  <option value="Branch">Branch</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                {t('Cancel')}
              </button>
              <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition">
                {t('Publish')}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 2 — CALENDAR & MEETING ROOMS
// ═══════════════════════════════════════════════════════════════════════════════

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function buildCalendarDays(year: number, month: number): (number | null)[] {
  const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
  // Convert to Mon-first: Sun=6, Mon=0, …
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const CalendarTab: FC = () => {
  const { t } = useTranslation();
  const [events, setEvents] = useState<CalendarEvent[]>(INITIAL_EVENTS);
  const [rooms, setRooms] = useState<MeetingRoom[]>(MEETING_ROOMS);
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);
  const [toast, setToast] = useState('');

  const [eventForm, setEventForm] = useState({ title: '', time: '', room: 'Boardroom A' as EventRoom, attendees: '' });
  const [bookForm, setBookForm] = useState({ room: 'Boardroom C' as EventRoom, timeFrom: '', timeTo: '', purpose: '' });

  const cells = useMemo(() => buildCalendarDays(viewYear, viewMonth), [viewYear, viewMonth]);

  // Days with events (set of day numbers for current month/year view)
  const eventDays = useMemo(() => {
    const s = new Set<number>();
    events.forEach(ev => {
      const d = new Date(ev.date);
      if (d.getFullYear() === viewYear && d.getMonth() === viewMonth) s.add(d.getDate());
    });
    return s;
  }, [events, viewMonth, viewYear]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('default', { month: 'long', year: 'numeric' });

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const handleDayClick = (day: number | null) => {
    if (!day) return;
    setSelectedDay(day);
    setShowEventModal(true);
  };

  const handleEventSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!eventForm.title.trim() || !selectedDay) return;
    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
    setEvents(prev => [...prev, { id: uid(), date: dateStr, ...eventForm }]);
    setEventForm({ title: '', time: '', room: 'Boardroom A', attendees: '' });
    setShowEventModal(false);
    setToast(t('Event added'));
    setTimeout(() => setToast(''), 3000);
  };

  const handleBookSubmit = (e: FormEvent) => {
    e.preventDefault();
    setRooms(prev => prev.map(r =>
      r.name === bookForm.room
        ? { ...r, booking: `${bookForm.timeFrom} – ${bookForm.timeTo}`, status: 'Booked' }
        : r,
    ));
    setShowBookModal(false);
    setToast(t('Room booked successfully'));
    setTimeout(() => setToast(''), 3000);
  };

  const isToday = (day: number | null) =>
    day !== null &&
    today.getFullYear() === viewYear &&
    today.getMonth() === viewMonth &&
    today.getDate() === day;

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast} />}

      {/* Calendar */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition">◀</button>
          <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">{monthLabel}</h4>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition">▶</button>
        </div>
        {/* Day headers */}
        <div className="grid grid-cols-7 mb-1">
          {DAYS.map(d => (
            <div key={d} className="text-center text-[10px] font-semibold text-slate-400 dark:text-slate-500 pb-1">{d}</div>
          ))}
        </div>
        {/* Day cells */}
        <div className="grid grid-cols-7 gap-0.5">
          {cells.map((day, i) => (
            <button
              key={i}
              disabled={!day}
              onClick={() => handleDayClick(day)}
              className={`relative flex flex-col items-center justify-center h-10 w-full rounded-lg text-xs transition font-medium
                ${!day ? 'invisible' : ''}
                ${isToday(day) ? 'bg-blue-600 text-white shadow' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'}
              `}
            >
              {day}
              {day && eventDays.has(day) && (
                <span className={`absolute bottom-1 h-1 w-1 rounded-full ${isToday(day) ? 'bg-white' : 'bg-blue-500'}`} />
              )}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-3 text-center">{t('Click a day to add an event')}</p>
      </div>

      {/* Meeting rooms */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">🏢 {t('Meeting Room Availability')}</h4>
          <button
            onClick={() => setShowBookModal(true)}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
          >
            + {t('Book Room')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-700">
                <th className="text-left pb-2 text-slate-500 dark:text-slate-400 font-semibold">{t('Room')}</th>
                <th className="text-left pb-2 text-slate-500 dark:text-slate-400 font-semibold">{t('Capacity')}</th>
                <th className="text-left pb-2 text-slate-500 dark:text-slate-400 font-semibold">{t("Today's Booking")}</th>
                <th className="text-left pb-2 text-slate-500 dark:text-slate-400 font-semibold">{t('Status')}</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map(r => (
                <tr key={r.name} className="border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                  <td className="py-2.5 font-medium text-slate-800 dark:text-slate-100">{r.name}</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">{r.capacity} {t('pax')}</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">{r.booking}</td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusStyle[r.status]}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Event Modal */}
      {showEventModal && (
        <Modal
          title={`${t('Add Event')} — ${String(selectedDay).padStart(2, '0')} ${monthLabel}`}
          onClose={() => setShowEventModal(false)}
        >
          <form onSubmit={handleEventSubmit} className="space-y-4">
            <div>
              <label className={labelClass}>{t('Event Title')}</label>
              <input value={eventForm.title} onChange={e => setEventForm(f => ({ ...f, title: e.target.value }))} required className={fieldClass} placeholder={t('e.g. Sprint Planning')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>{t('Time')}</label>
                <input type="time" value={eventForm.time} onChange={e => setEventForm(f => ({ ...f, time: e.target.value }))} className={fieldClass} />
              </div>
              <div>
                <label className={labelClass}>{t('Room')}</label>
                <select value={eventForm.room} onChange={e => setEventForm(f => ({ ...f, room: e.target.value as EventRoom }))} className={fieldClass}>
                  <option>Boardroom A</option>
                  <option>Boardroom B</option>
                  <option>Boardroom C</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass}>{t('Attendees')}</label>
              <input value={eventForm.attendees} onChange={e => setEventForm(f => ({ ...f, attendees: e.target.value }))} className={fieldClass} placeholder={t('Names or teams…')} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowEventModal(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">{t('Cancel')}</button>
              <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition">{t('Add Event')}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Book Room Modal */}
      {showBookModal && (
        <Modal title={t('Book a Room')} onClose={() => setShowBookModal(false)}>
          <form onSubmit={handleBookSubmit} className="space-y-4">
            <div>
              <label className={labelClass}>{t('Room')}</label>
              <select value={bookForm.room} onChange={e => setBookForm(f => ({ ...f, room: e.target.value as EventRoom }))} className={fieldClass}>
                <option>Boardroom A</option>
                <option>Boardroom B</option>
                <option>Boardroom C</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>{t('From')}</label>
                <input type="time" value={bookForm.timeFrom} onChange={e => setBookForm(f => ({ ...f, timeFrom: e.target.value }))} required className={fieldClass} />
              </div>
              <div>
                <label className={labelClass}>{t('To')}</label>
                <input type="time" value={bookForm.timeTo} onChange={e => setBookForm(f => ({ ...f, timeTo: e.target.value }))} required className={fieldClass} />
              </div>
            </div>
            <div>
              <label className={labelClass}>{t('Purpose')}</label>
              <input value={bookForm.purpose} onChange={e => setBookForm(f => ({ ...f, purpose: e.target.value }))} className={fieldClass} placeholder={t('Meeting purpose…')} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowBookModal(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">{t('Cancel')}</button>
              <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition">{t('Book')}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 3 — NOTIFICATIONS / ALERT QUEUE
// ═══════════════════════════════════════════════════════════════════════════════

const channelIcon: Record<NotifChannel, string> = {
  'In-App': '💬',
  'SMS': '📱',
  'Email': '📧',
};

const NotificationsTab: FC = () => {
  const { t } = useTranslation();
  const [log, setLog] = useState<NotifLog[]>(INITIAL_NOTIF_LOG);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    message: '',
    channelInApp: true,
    channelSMS: false,
    channelEmail: false,
    audience: 'All',
  });

  const kpis = [
    { label: t('Total Sent'), value: '342', icon: '📤', color: 'text-blue-600 dark:text-blue-400' },
    { label: t('Delivery Rate'), value: '98.4%', icon: '✅', color: 'text-emerald-600 dark:text-emerald-400' },
    { label: t('Pending Queue'), value: '0', icon: '⏳', color: 'text-amber-600 dark:text-amber-400' },
    { label: t('Failed'), value: '2', icon: '❌', color: 'text-rose-600 dark:text-rose-400' },
  ];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.message.trim()) return;
    const channels: NotifChannel[] = [];
    if (form.channelInApp) channels.push('In-App');
    if (form.channelSMS) channels.push('SMS');
    if (form.channelEmail) channels.push('Email');
    if (channels.length === 0) return;

    const audience = form.audience === 'All' ? 'All Staff' : form.audience === 'Dept' ? 'Department' : 'Branch';
    const now = new Date().toLocaleString('en-GB', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '');

    const newEntries: NotifLog[] = channels.map(ch => ({
      id: uid(),
      recipient: audience,
      channel: ch,
      message: form.message.length > 60 ? form.message.slice(0, 60) + '…' : form.message,
      sentAt: now,
      status: 'Pending' as NotifStatus,
    }));

    setLog(prev => [...newEntries, ...prev]);
    setForm({ message: '', channelInApp: true, channelSMS: false, channelEmail: false, audience: 'All' });
    setShowModal(false);
    setToast(t('Announcement dispatched'));
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast} />}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map(k => (
          <div key={k.label} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-xs flex items-center gap-3">
            <span className="text-2xl">{k.icon}</span>
            <div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{k.label}</p>
              <p className={`text-xl font-bold ${k.color}`}>{k.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table header + action */}
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">🔔 {t('Recent Notification Log')}</h4>
        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
        >
          📢 {t('Send Announcement')}
        </button>
      </div>

      {/* Log table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xs overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="border-b border-slate-100 dark:border-slate-700">
            <tr>
              {[t('Recipient'), t('Channel'), t('Message'), t('Sent At'), t('Status')].map(h => (
                <th key={h} className="text-left px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {log.map(row => (
              <tr key={row.id} className="border-b border-slate-50 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-100">{row.recipient}</td>
                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                  {channelIcon[row.channel]} {row.channel}
                </td>
                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400 max-w-[180px] truncate">{row.message}</td>
                <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">{row.sentAt}</td>
                <td className="px-4 py-2.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusStyle[row.status]}`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Send Announcement Modal */}
      {showModal && (
        <Modal title={t('Send Announcement')} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelClass}>{t('Message')}</label>
              <textarea
                value={form.message}
                onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                required
                className={`${fieldClass} h-28 resize-none`}
                placeholder={t('Type your announcement…')}
              />
            </div>
            <div>
              <label className={labelClass}>{t('Channels')}</label>
              <div className="flex gap-4 mt-1">
                {(['channelInApp', 'channelSMS', 'channelEmail'] as const).map((key, i) => {
                  const labels = ['In-App', 'SMS', 'Email'];
                  return (
                    <label key={key} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form[key]}
                        onChange={e => setForm(f => ({ ...f, [key]: e.target.checked }))}
                        className="accent-blue-600"
                      />
                      {labels[i]}
                    </label>
                  );
                })}
              </div>
            </div>
            <div>
              <label className={labelClass}>{t('Audience')}</label>
              <select
                value={form.audience}
                onChange={e => setForm(f => ({ ...f, audience: e.target.value }))}
                className={fieldClass}
              >
                <option value="All">All Staff</option>
                <option value="Dept">Department</option>
                <option value="Branch">Branch</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">{t('Cancel')}</button>
              <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition">{t('Send')}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN VIEW
// ═══════════════════════════════════════════════════════════════════════════════

type TabKey = 'notice' | 'calendar' | 'notifications';

interface TabDef { key: TabKey; label: string; icon: string; }

export function CollaborationAndCalendarView() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabKey>('notice');
  const [showTutorial, setShowTutorial] = useState(false);

  const tabs: TabDef[] = [
    { key: 'notice', icon: '📰', label: t('Notice Board') },
    { key: 'calendar', icon: '📅', label: t('Calendar & Rooms') },
    { key: 'notifications', icon: '🔔', label: t('Alert Queue') },
  ];

  return (
    <div className="space-y-5 text-xs">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-2xl">📢</span>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t('Communication, Calendar & Notification Center')}</h2>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 font-semibold">
              {t('Sections 31–33')}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {t('Real-time corporate notice board, universal multi-view calendar, meeting room bookings, and omnichannel alert queues.')}
          </p>
        </div>
        <button
          onClick={() => setShowTutorial(v => !v)}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition flex items-center gap-1.5 shadow-2xs shrink-0"
        >
          <span>💡</span> {t('Module Tutorial & SOP')}
        </button>
      </div>

      {showTutorial && (
        <div className="mb-2">
          <TutorialsHub initialModuleKey="Core.Notifications" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Tab bar */}
      <div className="flex gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1 rounded-xl shadow-xs overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold transition whitespace-nowrap text-xs ${
              activeTab === tab.key
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'notice' && <NoticeBoardTab />}
        {activeTab === 'calendar' && <CalendarTab />}
        {activeTab === 'notifications' && <NotificationsTab />}
      </div>
    </div>
  );
}
