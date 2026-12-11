import React, { useState } from 'react';
import { Search, Clock, MapPin, PhoneCall, ShieldCheck } from 'lucide-react';
import {
  DEPARTMENT_DIRECTORY,
  HOSPITAL_INFO,
  OPD_SOP_STEPS,
} from '../data/hospitalKnowledgeBase';
import type { SyntheticOpdVisit } from '../data/syntheticOpdData';
import { lookupTokenStatus } from '../lib/analytics';
import { ChatPanel } from './ChatPanel';

interface PatientViewProps {
  visits: SyntheticOpdVisit[];
  activeBroadcast: string | null;
}

export function PatientView({ visits, activeBroadcast }: PatientViewProps) {
  const [tokenQuery, setTokenQuery] = useState('OPD-104');
  const [submittedToken, setSubmittedToken] = useState('OPD-104');

  const activeTokens = visits
    .filter((v) => v.status === 'Waiting' || v.status === 'Checked-In')
    .slice(0, 6);

  const lookup = lookupTokenStatus(visits, submittedToken);

  const livePatientSnapshot = {
    activeQueueCount: visits.filter((v) => v.status !== 'Completed').length,
    departmentCurrentTokens: DEPARTMENT_DIRECTORY.map((dept) => {
      const deptQueue = visits.filter(
        (v) => v.department === dept.name && v.status !== 'Completed'
      );
      const serving = deptQueue.find((v) => v.status === 'In Consultation');
      const waitingCount = deptQueue.filter(
        (v) => v.status === 'Waiting' || v.status === 'Checked-In'
      ).length;
      return {
        department: dept.name,
        currentlyServing: serving?.tokenNumber ?? 'None',
        waitingCount,
        estWaitMins: waitingCount * 10,
      };
    }),
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Aarogya Multispeciality Hospital · Outpatient Helpdesk
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight text-balance">
            Patient OPD Navigation & Live Queue Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Check your synthetic OPD token wait time, find department floors and timings, or ask non-clinical questions in plain English.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shrink-0">
          <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>Non-Clinical Assistant · Synthetic Demo Data Only</span>
        </div>
      </div>

      {/* Receptionist Delay Broadcast Banner (Human-in-the-loop announcement) */}
      {activeBroadcast && (
        <div
          role="status"
          className="flex items-start gap-3 bg-amber-50 border border-amber-300 rounded-lg px-4 py-3 text-sm text-amber-950"
        >
          <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-semibold">OPD Reception Desk Notice: </span>
            <span>{activeBroadcast}</span>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Token Checker + Hospital Wayfinding */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Token Wait Checker (Conventional Automation + Analytics) */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-900">
              Live Token Wait-Time Checker
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter a synthetic Token ID to view patients ahead and estimated wait time.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmittedToken(tokenQuery);
              }}
              className="mt-4 flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={tokenQuery}
                  onChange={(e) => setTokenQuery(e.target.value)}
                  placeholder="e.g. OPD-104"
                  aria-label="Synthetic Token ID"
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Check Status
              </button>
            </form>

            {/* Quick sample tokens */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span>Sample active tokens:</span>
              {activeTokens.map((t) => (
                <button
                  key={t.tokenNumber}
                  type="button"
                  onClick={() => {
                    setTokenQuery(t.tokenNumber);
                    setSubmittedToken(t.tokenNumber);
                  }}
                  className={`font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                    submittedToken.toUpperCase() === t.tokenNumber
                      ? 'bg-teal-50 border-teal-600 text-teal-800 font-medium'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {t.tokenNumber}
                </button>
              ))}
            </div>

            {/* Token Result Display */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              {!lookup.found || !lookup.visit ? (
                <p className="text-sm text-slate-600">
                  Token <span className="font-mono font-medium">{submittedToken || '—'}</span> was not found in the synthetic queue. Try <span className="font-mono">OPD-104</span> or select a sample token above.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">
                        {lookup.visit.department} · {lookup.departmentFloor}, {lookup.departmentWing}
                      </div>
                      <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                        {lookup.visit.tokenNumber}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium px-2.5 py-1 rounded-md border ${
                        lookup.isDelayed
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : lookup.visit.status === 'In Consultation'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {lookup.isDelayed ? 'Delayed (>30m)' : lookup.visit.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100">
                    <div>
                      <div className="text-xs text-slate-500">Now Serving</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                        {lookup.currentlyServingToken}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Patients Ahead</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                        {lookup.patientsAhead}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Est. Wait</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-teal-700 mt-0.5">
                        {lookup.estimatedWaitMins === 0
                          ? 'Active / Done'
                          : `~${lookup.estimatedWaitMins} min`}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <div>
                      Doctor: <span className="font-medium text-slate-800">{lookup.visit.doctorName}</span> · {lookup.departmentRooms}
                    </div>
                    <div>
                      Visit Type: <span className="font-medium text-slate-800">{lookup.visit.visitType}</span>
                      {lookup.visit.slotTime !== '--' ? ` · Slot ${lookup.visit.slotTime}` : ''}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* OPD Quick Guide & Escalation Info */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 flex-1">
            <h2 className="text-base font-semibold text-slate-900">
              OPD Step-by-Step Guide & Helpdesk
            </h2>
            <ol className="mt-3 space-y-2 text-xs text-slate-600 leading-relaxed">
              {OPD_SOP_STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <div className="mt-5 pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-slate-800">Human Helpdesk:</strong> {HOSPITAL_INFO.helpdeskCounters}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <PhoneCall className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-slate-800">Urgent Symptoms / Emergency:</strong> {HOSPITAL_INFO.emergencyDesk}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Conversational Patient AI Assistant */}
        <div className="lg:col-span-7">
          <ChatPanel
            role="patient"
            title="SmartOPD AI — Patient Assistant"
            subtitle="Ask about department locations, OPD hours, consultation fees, or documents needed."
            initialGreeting="Namaste! Welcome to Aarogya Multispeciality Hospital. I can help you find OPD departments, check clinic timings, understand registration steps, or check queue status. For medical advice or symptoms, please speak directly with an OPD doctor."
            quickPrompts={[
              'Where is Orthopedics OPD and what documents do I need?',
              'What are Cardiology OPD timings and consultation fees?',
              'How long is the current queue in General Medicine?',
              'I have chest pain, which medicine should I take?',
            ]}
            placeholder="Ask about floors, timings, documents, or queue wait..."
            liveSnapshot={livePatientSnapshot}
          />
        </div>
      </div>

      {/* Department Directory Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Aarogya Multispeciality Hospital — OPD Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Morning OPD: {HOSPITAL_INFO.opdHours.morning} · Evening OPD: {HOSPITAL_INFO.opdHours.evening}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Registration</th>
                <th className="py-3 px-4">Doctors (Synthetic)</th>
                <th className="py-3 px-4 text-right">New Fee</th>
                <th className="py-3 px-4 text-right">Follow-Up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {DEPARTMENT_DIRECTORY.map((dept) => (
                <tr key={dept.name} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {dept.name}
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-xs">
                    {dept.floor}, {dept.wing} · {dept.rooms}
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-xs whitespace-nowrap">
                    {dept.registrationCounter}
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-xs">
                    {dept.doctors.map((d) => `${d.name} (${d.shift})`).join(' · ')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    ₹{dept.feeStandardInr}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    ₹{dept.feeFollowUpInr}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
