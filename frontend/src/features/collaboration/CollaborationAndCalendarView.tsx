import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

export function CollaborationAndCalendarView() {
  const [activeTab, setActiveTab] = useState<'notice' | 'calendar' | 'notifications'>('notice');
  const [showTutorial, setShowTutorial] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📢</span>
            <h2 className="text-lg font-bold text-slate-900">Communication, Calendar & Notification Center</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              Sections 31-33
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time corporate notice board, universal multi-view calendar, meeting room bookings, and omnichannel alert queues.
          </p>
        </div>

        <button
          onClick={() => setShowTutorial(true)}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition flex items-center gap-1.5 shadow-2xs"
        >
          <span>💡</span> Module Tutorial & SOP
        </button>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Core.Notifications" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex space-x-1 border-b border-slate-200 bg-white p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('notice')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'notice' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          📰 Company Notice Board (Sec 31)
        </button>
        <button
          onClick={() => setActiveTab('calendar')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'calendar' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          📅 Calendar & Meeting Rooms (Sec 33)
        </button>
        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'notifications' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🔔 Omnichannel Alert Queue (Sec 32)
        </button>
      </div>

      {/* Notice Board */}
      {activeTab === 'notice' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900">Corporate Announcements & Digital Bulletin</h3>
            <button className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold">+ Publish Notice</button>
          </div>
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-bold text-slate-800 text-sm">Q4 Strategy & Cloud Migration Milestone</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">IMPORTANT</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              All branches successfully migrated to Dapper Clean Architecture and PowerSync Local-first SQLite.
              System latency benchmarked at &lt; 50ms across POS terminals.
            </p>
            <span className="text-[11px] text-slate-400 block pt-1 border-t border-slate-200/60">
              Published by Management Directorate • Gulshan HQ • All Staff
            </span>
          </div>
        </div>
      )}

      {/* Calendar & Rooms */}
      {activeTab === 'calendar' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900">Reserved Physical Assets & Meeting Boardrooms</h3>
            <button className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold">+ Book Room / Vehicle</button>
          </div>
          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50 flex justify-between items-center">
            <div>
              <span className="font-bold text-slate-800">Main Executive Boardroom (Gulshan HQ)</span>
              <p className="text-slate-500 mt-0.5">Today 3:00 PM - 4:30 PM | Booked by: Tariqul Islam (Engineering)</p>
              <p className="text-slate-400 text-[11px]">Conflict Engine: Verified 0 overlapping schedules</p>
            </div>
            <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-bold">CONFIRMED</span>
          </div>
        </div>
      )}

      {/* Notifications */}
      {activeTab === 'notifications' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">Live Notification Dispatch Channels</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
              <span className="font-bold text-slate-800">In-App WebSocket</span>
              <p className="text-slate-500 mt-1">SignalR Hub: Connected</p>
            </div>
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
              <span className="font-bold text-slate-800">SMS Gateway</span>
              <p className="text-slate-500 mt-1">Telecom Gateway: Operational</p>
            </div>
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
              <span className="font-bold text-slate-800">Transactional Email</span>
              <p className="text-slate-500 mt-1">SMTP / MailKit: Queue 0 Pending</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

