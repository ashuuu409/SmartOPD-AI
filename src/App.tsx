import React, { useState } from 'react';
import {
  INITIAL_SYNTHETIC_APPOINTMENTS,
  INITIAL_SYNTHETIC_VISITS,
  type AppointmentStatus,
  type SyntheticAppointment,
  type SyntheticOpdVisit,
  type VisitStatus,
} from './data/syntheticOpdData';
import { PatientView } from './components/PatientView';
import { ReceptionView } from './components/ReceptionView';
import { AdminView } from './components/AdminView';
import { MethodologyView } from './components/MethodologyView';

type AppWorkspace = 'patient' | 'reception' | 'admin' | 'methodology';

const NAV_ITEMS: { id: AppWorkspace; label: string }[] = [
  { id: 'patient', label: 'Patient Assistant' },
  { id: 'reception', label: 'Reception Desk' },
  { id: 'admin', label: 'Admin Analytics' },
  { id: 'methodology', label: 'Solution Design' },
];

export default function App() {
  const [workspace, setWorkspace] = useState<AppWorkspace>('patient');
  const [visits, setVisits] = useState<SyntheticOpdVisit[]>(INITIAL_SYNTHETIC_VISITS);
  const [appointments, setAppointments] = useState<SyntheticAppointment[]>(
    INITIAL_SYNTHETIC_APPOINTMENTS
  );
  const [activeBroadcast, setActiveBroadcast] = useState<string | null>(null);

  function handleAdvanceVisitStatus(visitId: string, nextStatus: VisitStatus) {
    setVisits((prev) =>
      prev.map((v) => (v.visitId === visitId ? { ...v, status: nextStatus } : v))
    );
  }

  function handleUpdateAppointmentStatus(
    appointmentId: string,
    nextStatus: AppointmentStatus
  ) {
    setAppointments((prev) =>
      prev.map((a) =>
        a.appointmentId === appointmentId ? { ...a, status: nextStatus } : a
      )
    );
  }

  function handleResetDemoData() {
    setVisits(INITIAL_SYNTHETIC_VISITS);
    setAppointments(INITIAL_SYNTHETIC_APPOINTMENTS);
    setActiveBroadcast(null);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setWorkspace('patient');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            SmartOPD AI
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Workspace navigation"
            className="flex items-center gap-6 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = workspace === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setWorkspace(item.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-teal-700 text-teal-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetDemoData}
              className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset Demo Data
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {workspace === 'patient' && (
          <PatientView visits={visits} activeBroadcast={activeBroadcast} />
        )}
        {workspace === 'reception' && (
          <ReceptionView
            visits={visits}
            appointments={appointments}
            onAdvanceVisitStatus={handleAdvanceVisitStatus}
            onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
            activeBroadcast={activeBroadcast}
            onSetBroadcast={setActiveBroadcast}
          />
        )}
        {workspace === 'admin' && (
          <AdminView visits={visits} appointments={appointments} />
        )}
        {workspace === 'methodology' && (
          <MethodologyView visits={visits} appointments={appointments} />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Aarogya Multispeciality Hospital · Synthetic Academic Dataset (500 OPD Visits · 225 Scheduled Appointments)
          </span>
          <span>
            Administrative & Queue Assistance Only · Not for Clinical Diagnosis or Medical Advice
          </span>
        </div>
      </footer>
    </div>
  );
}
