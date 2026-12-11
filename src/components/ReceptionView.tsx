import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Search,
  Megaphone,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import {
  DEPARTMENT_DIRECTORY,
  type DepartmentName,
} from '../data/hospitalKnowledgeBase';
import type {
  AppointmentStatus,
  SyntheticAppointment,
  SyntheticOpdVisit,
  VisitStatus,
} from '../data/syntheticOpdData';
import { isDelayedToken } from '../lib/analytics';
import { ChatPanel } from './ChatPanel';

interface ReceptionViewProps {
  visits: SyntheticOpdVisit[];
  appointments: SyntheticAppointment[];
  onAdvanceVisitStatus: (visitId: string, nextStatus: VisitStatus) => void;
  onUpdateAppointmentStatus: (appointmentId: string, nextStatus: AppointmentStatus) => void;
  activeBroadcast: string | null;
  onSetBroadcast: (msg: string | null) => void;
}

export function ReceptionView({
  visits,
  appointments,
  onAdvanceVisitStatus,
  onUpdateAppointmentStatus,
  activeBroadcast,
  onSetBroadcast,
}: ReceptionViewProps) {
  const [activeTab, setActiveTab] = useState<'queue' | 'appointments'>('queue');
  const [deptFilter, setDeptFilter] = useState<'All' | DepartmentName>('All');
  const [statusFilter, setStatusFilter] = useState<'Active' | 'Delayed' | 'Completed'>('Active');
  const [searchQuery, setSearchQuery] = useState('');
  const [broadcastDraft, setBroadcastDraft] = useState(
    activeBroadcast ??
      'Orthopedics Morning OPD is running ~25 minutes behind schedule. Thank you for your patience.'
  );

  // Today's active & recent desk queue (last 28 visits OPD-101..OPD-128 plus any newly completed today)
  const deskVisits = useMemo(() => visits.slice(472), [visits]);

  const activeCount = deskVisits.filter((v) => v.status !== 'Completed').length;
  const delayedVisits = deskVisits.filter(isDelayedToken);
  const avgDeskWait = Math.round(
    deskVisits.reduce((s, v) => s + v.waitTimeMins, 0) / Math.max(1, deskVisits.length)
  );

  const filteredQueue = useMemo(() => {
    return deskVisits.filter((v) => {
      if (deptFilter !== 'All' && v.department !== deptFilter) return false;
      if (statusFilter === 'Active' && v.status === 'Completed') return false;
      if (statusFilter === 'Delayed' && !isDelayedToken(v)) return false;
      if (statusFilter === 'Completed' && v.status !== 'Completed') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        if (
          !v.tokenNumber.toLowerCase().includes(q) &&
          !v.patientAlias.toLowerCase().includes(q) &&
          !v.department.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [deskVisits, deptFilter, statusFilter, searchQuery]);

  const filteredAppointments = useMemo(() => {
    return appointments
      .filter((a) => {
        if (deptFilter !== 'All' && a.department !== deptFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          if (
            !a.appointmentId.toLowerCase().includes(q) &&
            !a.patientAlias.toLowerCase().includes(q) &&
            !a.department.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .slice(0, 40);
  }, [appointments, deptFilter, searchQuery]);

  function getNextStatus(current: VisitStatus): { label: string; next: VisitStatus } | null {
    if (current === 'Waiting') return { label: 'Check In', next: 'Checked-In' };
    if (current === 'Checked-In') return { label: 'Call to Doctor', next: 'In Consultation' };
    if (current === 'In Consultation') return { label: 'Mark Done', next: 'Completed' };
    return null;
  }

  const receptionSnapshot = {
    activeDeskQueue: activeCount,
    delayedOver30mCount: delayedVisits.length,
    delayedTokens: delayedVisits.map((v) => ({
      token: v.tokenNumber,
      department: v.department,
      waitMins: v.waitTimeMins,
    })),
    avgDeskWaitMins: avgDeskWait,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Front-Desk Operations · Counters 1–3
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Receptionist Live Queue & Appointment Desk
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage walk-in and scheduled patient tokens manually, monitor 30-minute delay alerts, and publish lobby notices.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-4 bg-white border border-slate-200 rounded-xl px-5 py-3 shrink-0">
          <div>
            <div className="text-xs text-slate-500">Active Queue</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-slate-900">
              {activeCount}
            </div>
          </div>
          <div className="border-l border-slate-200 pl-4">
            <div className="text-xs text-slate-500">Desk Avg Wait</div>
            <div className="text-xl font-semibold font-mono tabular-nums text-slate-900">
              {avgDeskWait}m
            </div>
          </div>
          <div className="border-l border-slate-200 pl-4">
            <div className="text-xs text-slate-500">Delayed (&gt;30m)</div>
            <div
              className={`text-xl font-semibold font-mono tabular-nums ${
                delayedVisits.length > 0 ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {delayedVisits.length}
            </div>
          </div>
        </div>
      </div>

      {/* Human-in-the-loop Lobby Broadcast Control */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 shrink-0">
          <Megaphone className="w-4 h-4 text-teal-700" aria-hidden="true" />
          <span>Patient Lobby Notice:</span>
        </div>
        <input
          type="text"
          value={broadcastDraft}
          onChange={(e) => setBroadcastDraft(e.target.value)}
          aria-label="Lobby delay notice message"
          className="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSetBroadcast(broadcastDraft.trim() || null)}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Publish to Patient View
          </button>
          {activeBroadcast && (
            <button
              type="button"
              onClick={() => onSetBroadcast(null)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Clear Notice
            </button>
          )}
        </div>
      </section>

      {/* Main Grid: Queue Board + Staff AI Helper */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setActiveTab('queue')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'queue'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Live OPD Queue ({deskVisits.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('appointments')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'appointments'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Scheduled Appointments ({appointments.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value as 'All' | DepartmentName)}
                aria-label="Filter by department"
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="All">All Departments</option>
                {DEPARTMENT_DIRECTORY.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>

              {activeTab === 'queue' && (
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['Active', 'Delayed', 'Completed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        statusFilter === st
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search token or ID..."
                  aria-label="Search token or synthetic ID"
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 w-40 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          </div>

          {/* Data Table */}
          {activeTab === 'queue' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Token</th>
                    <th className="py-2.5 px-4">Department</th>
                    <th className="py-2.5 px-4">Visit Type</th>
                    <th className="py-2.5 px-4 text-right">Wait</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Reception Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredQueue.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                        No tokens match the selected filters. Try switching to Active or clearing your search.
                      </td>
                    </tr>
                  ) : (
                    filteredQueue.map((visit) => {
                      const delayed = isDelayedToken(visit);
                      const action = getNextStatus(visit.status);
                      return (
                        <tr
                          key={visit.visitId}
                          className={`hover:bg-slate-50 transition-colors ${
                            delayed ? 'bg-red-50/40' : ''
                          }`}
                        >
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                            {visit.tokenNumber}
                            <div className="text-[11px] font-normal text-slate-500">
                              {visit.patientAlias}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-slate-800">
                            <div className="font-medium">{visit.department}</div>
                            <div className="text-[11px] text-slate-500">{visit.doctorName}</div>
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                            {visit.visitType}
                            {visit.slotTime !== '--' ? ` · ${visit.slotTime}` : ''}
                          </td>
                          <td
                            className={`py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                              delayed ? 'text-red-700 font-semibold' : 'text-slate-700'
                            }`}
                          >
                            {visit.waitTimeMins}m
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            {delayed ? (
                              <span className="inline-flex items-center gap-1 font-medium text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                                <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                Delayed (&gt;30m)
                              </span>
                            ) : visit.status === 'In Consultation' ? (
                              <span className="inline-flex items-center gap-1 font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                In Consultation
                              </span>
                            ) : visit.status === 'Completed' ? (
                              <span className="inline-flex items-center gap-1 font-medium text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                Completed
                              </span>
                            ) : (
                              <span className="inline-flex items-center font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                                {visit.status}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            {action ? (
                              <button
                                type="button"
                                onClick={() => onAdvanceVisitStatus(visit.visitId, action.next)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors cursor-pointer"
                              >
                                <span>{action.label}</span>
                                <ArrowRight className="w-3 h-3" aria-hidden="true" />
                              </button>
                            ) : (
                              <span className="text-slate-400">Closed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Appointment ID</th>
                    <th className="py-2.5 px-4">Department</th>
                    <th className="py-2.5 px-4">Shift & Slot</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Mark Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredAppointments.map((apt) => (
                    <tr key={apt.appointmentId} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                        {apt.appointmentId}
                        <div className="text-[11px] font-normal text-slate-500">
                          {apt.patientAlias}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-800">
                        {apt.department} · <span className="font-mono">{apt.doctorCode}</span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 font-mono tabular-nums">
                        {apt.shift} · {apt.scheduledSlot}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-block font-medium px-2 py-0.5 rounded border ${
                            apt.status === 'No-Show'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : apt.status === 'Attended'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {apt.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateAppointmentStatus(apt.appointmentId, 'Attended')}
                          className="px-2 py-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer"
                        >
                          Attended
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateAppointmentStatus(apt.appointmentId, 'No-Show')}
                          className="px-2 py-1 text-[11px] font-medium text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer"
                        >
                          No-Show
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
                Showing first 40 matching records from the 225 synthetic scheduled appointments.
              </div>
            </div>
          )}
        </div>

        {/* Staff AI Helper */}
        <div className="xl:col-span-4">
          <ChatPanel
            role="receptionist"
            title="Receptionist AI Quick-Helper"
            subtitle="Draft polite patient delay announcements and verify OPD desk protocols."
            initialGreeting="Hello Desk Coordinator! I can help you draft polite announcements for delayed OPDs, check doctor schedules, or answer patient routing questions."
            quickPrompts={[
              'Draft a polite announcement for patients waiting over 30 minutes in Orthopedics',
              'Which tokens are currently delayed over 30 minutes?',
              'What documents should a Cardiology follow-up patient bring?',
            ]}
            placeholder="Ask for a delay notice or SOP check..."
            liveSnapshot={receptionSnapshot}
          />
        </div>
      </div>
    </div>
  );
}
