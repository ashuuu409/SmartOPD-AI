import React, { useMemo, useState } from 'react';
import {
  DEPARTMENT_DIRECTORY,
  type DepartmentName,
} from '../data/hospitalKnowledgeBase';
import type {
  ShiftType,
  SyntheticAppointment,
  SyntheticOpdVisit,
  VisitType,
} from '../data/syntheticOpdData';
import { computeOpdAnalytics, type AnalyticsFilters } from '../lib/analytics';
import { ChatPanel } from './ChatPanel';

interface AdminViewProps {
  visits: SyntheticOpdVisit[];
  appointments: SyntheticAppointment[];
}

export function AdminView({ visits, appointments }: AdminViewProps) {
  const [filters, setFilters] = useState<AnalyticsFilters>({
    department: 'All',
    visitType: 'All',
    shift: 'All',
  });

  const { kpis, departmentBreakdown, hourlyFootfall } = useMemo(
    () => computeOpdAnalytics(visits, appointments, filters),
    [visits, appointments, filters]
  );

  const maxDeptWait = Math.max(
    40,
    ...departmentBreakdown.map((d) => d.avgWaitMins)
  );
  const maxHourlyCount = Math.max(
    1,
    ...hourlyFootfall.map((h) => h.visitCount)
  );

  const kpiCards = [
    {
      index: 'KPI 1',
      label: 'Avg Patient Waiting Time',
      value: `${kpis.avgWaitingTimeMins} min`,
      benchmark: 'Target <= 20 min',
      status: kpis.avgWaitingTimeMins <= 20 ? 'nominal' : kpis.avgWaitingTimeMins <= 28 ? 'warning' : 'alert',
      detail: 'Check-in to doctor start',
    },
    {
      index: 'KPI 2',
      label: 'Avg Consultation Duration',
      value: `${kpis.avgConsultDurationMins} min`,
      benchmark: 'Target 8–12 min',
      status: 'nominal',
      detail: 'Doctor service time',
    },
    {
      index: 'KPI 3',
      label: 'Total OPD Turnaround Time',
      value: `${kpis.avgTotalTatMins} min`,
      benchmark: 'Target <= 40 min',
      status: kpis.avgTotalTatMins <= 40 ? 'nominal' : 'warning',
      detail: 'Arrival to exit',
    },
    {
      index: 'KPI 4',
      label: 'Appointment No-Show Rate',
      value: `${kpis.noShowRatePct}%`,
      benchmark: `${kpis.appointmentAdherencePct}% adherence (${kpis.totalAppointmentsCount} appts)`,
      status: kpis.noShowRatePct <= 10 ? 'nominal' : 'warning',
      detail: `${kpis.noShowCount} missed scheduled slots`,
    },
    {
      index: 'KPI 5',
      label: 'Doctor & Room Utilization',
      value: `${kpis.doctorUtilizationPct}%`,
      benchmark: 'Target 75%–85%',
      status: kpis.doctorUtilizationPct >= 70 ? 'nominal' : 'warning',
      detail: 'Active consult / shift mins',
    },
    {
      index: 'KPI 6',
      label: 'Peak-Hour Throughput',
      value: `${kpis.peakHourThroughput} pts/hr`,
      benchmark: `Peak at ${kpis.peakHourLabel}`,
      status: kpis.delayedOver30Count > 0 ? 'warning' : 'nominal',
      detail: `${kpis.activeQueueCount} active (${kpis.delayedOver30Count} >30m)`,
    },
    {
      index: 'KPI 7',
      label: 'AI Resolution & CSAT Score',
      value: `${kpis.queryResolutionPct}% / ${kpis.avgCsatScore}`,
      benchmark: 'Target >= 70% · >= 4.2/5',
      status: kpis.queryResolutionPct >= 70 ? 'nominal' : 'warning',
      detail: 'Routine queries resolved + rating',
    },
  ] as const;

  const adminSnapshot = {
    filtersApplied: filters,
    sevenKpis: kpis,
    departmentSummary: departmentBreakdown,
    peakHours: hourlyFootfall,
  };

  return (
    <div className="space-y-6">
      {/* Header + Filters */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Hospital Administration · {kpis.totalVisitsCount} Synthetic Visits & {kpis.totalAppointmentsCount} Scheduled Appointments
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Hospital Administrator — 7-KPI OPD Analytics
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor department waiting bottlenecks, appointment adherence, and peak-hour footfall across Aarogya Multispeciality Hospital.
          </p>
        </div>

        {/* Interactive Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2 shrink-0">
          <select
            value={filters.department}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                department: e.target.value as 'All' | DepartmentName,
              }))
            }
            aria-label="Filter analytics by department"
            className="text-xs font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="All">All Departments (6)</option>
            {DEPARTMENT_DIRECTORY.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={filters.visitType}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                visitType: e.target.value as 'All' | VisitType,
              }))
            }
            aria-label="Filter analytics by visit type"
            className="text-xs font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="All">All Visit Types</option>
            <option value="Scheduled">Scheduled Only</option>
            <option value="Walk-in">Walk-in Only</option>
          </select>

          <select
            value={filters.shift}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                shift: e.target.value as 'All' | ShiftType,
              }))
            }
            aria-label="Filter analytics by shift"
            className="text-xs font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="All">All Shifts</option>
            <option value="Morning">Morning (9 AM – 1 PM)</option>
            <option value="Evening">Evening (4 PM – 7 PM)</option>
          </select>

          {(filters.department !== 'All' ||
            filters.visitType !== 'All' ||
            filters.shift !== 'All') && (
            <button
              type="button"
              onClick={() =>
                setFilters({ department: 'All', visitType: 'All', shift: 'All' })
              }
              className="px-2.5 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Seven Hospital Management KPIs Grid */}
      <section aria-label="Seven Hospital Management KPIs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card) => (
            <div
              key={card.index}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-medium text-slate-500">
                  {card.index}
                </span>
                <span
                  className={`font-medium ${
                    card.status === 'nominal'
                      ? 'text-emerald-700'
                      : card.status === 'warning'
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  {card.status === 'nominal'
                    ? 'On Target'
                    : card.status === 'warning'
                    ? 'Needs Review'
                    : 'Bottleneck'}
                </span>
              </div>
              <div className="mt-2.5">
                <div className="text-xs font-medium text-slate-600">
                  {card.label}
                </div>
                <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                  {card.value}
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                <span>{card.detail}</span>
                <span className="font-mono text-slate-600">{card.benchmark}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Charts Row: Department Bottlenecks + Hourly Surge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Department Avg Wait Comparison */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Department Waiting Time Bottlenecks
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Average waiting time (mins) compared against 20-minute hospital target
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">Target: 20m</span>
          </div>

          <div className="space-y-3.5">
            {departmentBreakdown.map((row) => {
              const widthPct = Math.min(100, Math.round((row.avgWaitMins / maxDeptWait) * 100));
              const isHigh = row.avgWaitMins > 28;
              const isModerate = row.avgWaitMins > 20 && row.avgWaitMins <= 28;
              return (
                <div key={row.department} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{row.department}</span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {row.avgWaitMins} min · TAT {row.avgTatMins}m ({row.visitCount} visits)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden relative">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isHigh
                          ? 'bg-red-600'
                          : isModerate
                          ? 'bg-amber-500'
                          : 'bg-teal-600'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Hourly Footfall Surge Chart */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Hourly OPD Arrival Surge & Congestion
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Visit volume by arrival hour (Morning 9–12 PM vs Evening 4–6 PM)
              </p>
            </div>
            <span className="text-xs font-mono text-teal-700 font-medium">
              Peak: {kpis.peakHourLabel}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4 border-b border-slate-200 pb-2">
            {hourlyFootfall.map((bucket) => {
              const barHeightPct = Math.max(
                8,
                Math.round((bucket.visitCount / maxHourlyCount) * 100)
              );
              const isPeak = bucket.label === kpis.peakHourLabel;
              return (
                <div
                  key={bucket.hour}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="text-[11px] font-mono tabular-nums text-slate-600">
                    {bucket.visitCount}
                  </span>
                  <div className="w-full flex items-end justify-center h-28">
                    <div
                      className={`w-full max-w-[36px] rounded-t-md transition-all duration-300 ${
                        isPeak ? 'bg-teal-700' : 'bg-slate-300 hover:bg-slate-400'
                      }`}
                      style={{ height: `${barHeightPct}%` }}
                      title={`${bucket.label}: ${bucket.visitCount} visits, avg wait ${bucket.avgWaitMins} min`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-7 gap-3 pt-2 text-center">
            {hourlyFootfall.map((bucket) => (
              <div key={bucket.hour} className="text-[11px] font-mono text-slate-500">
                <div>{bucket.label.replace(':00 ', '')}</div>
                <div className="text-[10px] text-slate-400">{bucket.avgWaitMins}m wait</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Department KPI Breakdown Table + Admin AI Analyst */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Department-Wise Performance Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Aggregated from synthetic OPD visits and scheduled appointment adherence
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Department</th>
                  <th className="py-2.5 px-3 text-right">Visits</th>
                  <th className="py-2.5 px-3 text-right">Sched / Walk</th>
                  <th className="py-2.5 px-3 text-right">Avg Wait</th>
                  <th className="py-2.5 px-3 text-right">Avg TAT</th>
                  <th className="py-2.5 px-4 text-right">No-Show</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {departmentBreakdown.map((row) => (
                  <tr key={row.department} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {row.department}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {row.visitCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {row.scheduledCount} / {row.walkInCount}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                        row.avgWaitMins > 28
                          ? 'text-red-700'
                          : row.avgWaitMins > 20
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {row.avgWaitMins}m
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.avgTatMins}m
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.noShowPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="xl:col-span-5">
          <ChatPanel
            role="admin"
            title="Admin Operational AI Analyst"
            subtitle="Ask Gemini to interpret the 7 KPIs and suggest non-clinical scheduling improvements."
            initialGreeting="Welcome, Hospital Administrator. I have the live summary of your 500 synthetic OPD visits, 225 scheduled appointments, and all 7 KPIs. Ask me to identify bottlenecks or suggest non-clinical workflow improvements."
            quickPrompts={[
              'Which department has the highest waiting time and why?',
              'Suggest 3 non-clinical steps to reduce morning peak congestion',
              'Summarize our no-show rate across the 225 scheduled appointments',
            ]}
            placeholder="Ask about department KPIs or scheduling bottlenecks..."
            liveSnapshot={adminSnapshot}
          />
        </div>
      </div>
    </div>
  );
}
