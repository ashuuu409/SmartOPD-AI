import React from 'react';
import { ShieldCheck, Database, Cpu, BarChart3, Workflow } from 'lucide-react';
import type { SyntheticAppointment, SyntheticOpdVisit } from '../data/syntheticOpdData';

interface MethodologyViewProps {
  visits: SyntheticOpdVisit[];
  appointments: SyntheticAppointment[];
}

export function MethodologyView({ visits, appointments }: MethodologyViewProps) {
  const scheduledVisits = visits.filter((v) => v.visitType === 'Scheduled').length;
  const walkInVisits = visits.filter((v) => v.visitType === 'Walk-in').length;
  const noShowAppointments = appointments.filter((a) => a.status === 'No-Show').length;

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200">
        <p className="text-xs font-medium text-teal-700 mb-1">
          MBA Healthcare & Hospital Management · Academic Architecture Reference
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Solution Design, Synthetic Dataset & Responsible AI Boundaries
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
          Overview of how SmartOPD AI separates conventional automation, data analytics, and artificial intelligence using 100% synthetic hospital records.
        </p>
      </div>

      {/* Synthetic Dataset Verification */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
            <Database className="w-4 h-4" aria-hidden="true" />
            <span>Synthetic OPD Visits</span>
          </div>
          <div className="text-3xl font-semibold font-mono tabular-nums text-slate-900 mt-2">
            {visits.length}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {scheduledVisits} scheduled visits · {walkInVisits} walk-in visits across 6 OPD departments.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
            <Database className="w-4 h-4" aria-hidden="true" />
            <span>Scheduled Appointments</span>
          </div>
          <div className="text-3xl font-semibold font-mono tabular-nums text-slate-900 mt-2">
            {appointments.length}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Includes {noShowAppointments} synthetic no-shows used to compute appointment adherence.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Privacy & Safety Posture</span>
          </div>
          <div className="text-lg font-semibold text-slate-900 mt-2">
            Zero PII / Zero Clinical Decisions
          </div>
          <p className="text-xs text-slate-600 mt-1">
            No real names, phone numbers, Aadhaar IDs, diagnoses, or medicine recommendations.
          </p>
        </div>
      </section>

      {/* Clear Distinction Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Technology Separation in SmartOPD AI
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Distinguishing deterministic rules, mathematical KPI analytics, and conversational Gemini AI
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Workflow className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>1. Conventional Automation</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Fixed if-then software rules with 100% predictable behavior.
            </p>
            <ul className="text-xs text-slate-700 space-y-1.5 pt-2">
              <li>· Advancing token status (`Waiting` → `Checked-In` → `In Consultation` → `Completed`).</li>
              <li>· Highlighting active tokens waiting more than 30 minutes.</li>
              <li>· Blocking 12-digit Aadhaar or mobile number patterns before LLM calls.</li>
            </ul>
          </div>

          <div className="p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <BarChart3 className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>2. Data Analytics</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mathematical aggregation over the 500 visits and 225 appointments.
            </p>
            <ul className="text-xs text-slate-700 space-y-1.5 pt-2">
              <li>· Calculating all 7 Hospital Management KPIs dynamically by filter.</li>
              <li>· Computing department wait-time averages and total turnaround time.</li>
              <li>· Identifying 10 AM – 12 PM morning arrival surge peaks.</li>
            </ul>
          </div>

          <div className="p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Cpu className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>3. Artificial Intelligence (Gemini)</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Natural-language guidance grounded strictly in hospital SOPs and KPIs.
            </p>
            <ul className="text-xs text-slate-700 space-y-1.5 pt-2">
              <li>· Answering patient wayfinding, timing, and document questions.</li>
              <li>· Drafting polite delay announcements for receptionists.</li>
              <li>· Summarizing operational bottlenecks for hospital administrators.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
