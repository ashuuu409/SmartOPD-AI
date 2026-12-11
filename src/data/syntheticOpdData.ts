import { DEPARTMENT_DIRECTORY, type DepartmentName } from './hospitalKnowledgeBase';

export type VisitStatus = 'Completed' | 'In Consultation' | 'Checked-In' | 'Waiting';
export type VisitType = 'Scheduled' | 'Walk-in';
export type ShiftType = 'Morning' | 'Evening';
export type AppointmentStatus = 'Attended' | 'Late' | 'No-Show' | 'Cancelled';

export interface SyntheticOpdVisit {
  visitId: string;
  tokenNumber: string;
  patientAlias: string;
  department: DepartmentName;
  doctorCode: string;
  doctorName: string;
  visitType: VisitType;
  shift: ShiftType;
  arrivalHour: number; // 9..19
  slotTime: string;
  registrationMins: number;
  waitTimeMins: number;
  consultDurationMins: number;
  totalTatMins: number;
  status: VisitStatus;
  resolvedByAssistant: boolean;
  csatScore: number; // 1..5
  appointmentId?: string;
}

export interface SyntheticAppointment {
  appointmentId: string;
  patientAlias: string;
  department: DepartmentName;
  doctorCode: string;
  shift: ShiftType;
  scheduledSlot: string;
  status: AppointmentStatus;
}

// Seeded deterministic PRNG (Mulberry32) so all 500 visits & 225 appointments are reproducible
function createRng(seed: number) {
  let a = seed;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface DeptProfile {
  name: DepartmentName;
  weight: number;
  baseWaitMorning: number;
  baseWaitEvening: number;
  baseConsult: number;
  noShowBias: number;
}

const DEPT_PROFILES: DeptProfile[] = [
  { name: 'General Medicine', weight: 0.26, baseWaitMorning: 26, baseWaitEvening: 19, baseConsult: 9, noShowBias: 0.09 },
  { name: 'Orthopedics', weight: 0.21, baseWaitMorning: 35, baseWaitEvening: 25, baseConsult: 11, noShowBias: 0.14 },
  { name: 'Cardiology', weight: 0.16, baseWaitMorning: 24, baseWaitEvening: 18, baseConsult: 12, noShowBias: 0.08 },
  { name: 'Pediatrics', weight: 0.15, baseWaitMorning: 21, baseWaitEvening: 17, baseConsult: 9, noShowBias: 0.10 },
  { name: 'Gynecology', weight: 0.12, baseWaitMorning: 23, baseWaitEvening: 18, baseConsult: 11, noShowBias: 0.11 },
  { name: 'ENT', weight: 0.10, baseWaitMorning: 15, baseWaitEvening: 12, baseConsult: 8, noShowBias: 0.07 },
];

function pickDepartment(r: number): DeptProfile {
  let acc = 0;
  for (const profile of DEPT_PROFILES) {
    acc += profile.weight;
    if (r <= acc) return profile;
  }
  return DEPT_PROFILES[0];
}

function formatSlot(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour > 12 ? hour - 12 : hour;
  const hh = String(h12).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${hh}:${mm} ${period}`;
}

function getDoctorForDept(dept: DepartmentName, shift: ShiftType) {
  const info = DEPARTMENT_DIRECTORY.find((d) => d.name === dept)!;
  const matching = info.doctors.filter((doc) => doc.shift === shift || doc.shift === 'Both');
  return matching[0] ?? info.doctors[0];
}

function generateSyntheticData(): {
  visits: SyntheticOpdVisit[];
  appointments: SyntheticAppointment[];
} {
  const rng = createRng(20261211);
  const appointments: SyntheticAppointment[] = [];
  const attendedAppointments: SyntheticAppointment[] = [];

  // 1. Generate exactly 225 Scheduled Appointments
  for (let i = 1; i <= 225; i++) {
    const profile = pickDepartment(rng());
    const shift: ShiftType = rng() < 0.64 ? 'Morning' : 'Evening';
    const doc = getDoctorForDept(profile.name, shift);
    const hour = shift === 'Morning' ? 9 + Math.floor(rng() * 4) : 16 + Math.floor(rng() * 3);
    const minute = [0, 15, 30, 45][Math.floor(rng() * 4)];

    const roll = rng();
    let status: AppointmentStatus = 'Attended';
    if (roll < profile.noShowBias) {
      status = 'No-Show';
    } else if (roll < profile.noShowBias + 0.03) {
      status = 'Cancelled';
    } else if (roll < profile.noShowBias + 0.09) {
      status = 'Late';
    }

    const apt: SyntheticAppointment = {
      appointmentId: `APT-${String(i).padStart(3, '0')}`,
      patientAlias: `Patient-A${String(i).padStart(3, '0')}`,
      department: profile.name,
      doctorCode: doc.code,
      shift,
      scheduledSlot: formatSlot(hour, minute),
      status,
    };

    appointments.push(apt);
    if (status === 'Attended' || status === 'Late') {
      attendedAppointments.push(apt);
    }
  }

  const visits: SyntheticOpdVisit[] = [];
  // Total OPD visits must equal exactly 500:
  // First ~195 come from Attended/Late scheduled appointments; remaining up to 500 are Walk-ins.
  const totalVisits = 500;
  const activeQueueStart = 473; // Last 28 visits (tokens OPD-101 to OPD-128) represent today's active OPD desk queue

  for (let i = 1; i <= totalVisits; i++) {
    const linkedApt = i <= attendedAppointments.length ? attendedAppointments[i - 1] : undefined;
    const isTodayQueue = i >= activeQueueStart;

    let department: DepartmentName;
    let shift: ShiftType;
    let visitType: VisitType;
    let slotTime = '--';
    let doctorCode: string;
    let patientAlias: string;

    if (linkedApt && !isTodayQueue) {
      department = linkedApt.department;
      shift = linkedApt.shift;
      visitType = 'Scheduled';
      slotTime = linkedApt.scheduledSlot;
      doctorCode = linkedApt.doctorCode;
      patientAlias = linkedApt.patientAlias;
    } else if (isTodayQueue) {
      // Today's active live queue: deterministic mix across departments with tokens OPD-101..OPD-128
      const queueIdx = i - activeQueueStart; // 0..27
      const deptCycle: DepartmentName[] = [
        'Cardiology',
        'Orthopedics',
        'Pediatrics',
        'General Medicine',
        'Gynecology',
        'ENT',
      ];
      department = deptCycle[queueIdx % deptCycle.length];
      shift = 'Morning';
      visitType = queueIdx % 2 === 0 ? 'Scheduled' : 'Walk-in';
      const doc = getDoctorForDept(department, shift);
      doctorCode = doc.code;
      patientAlias = `Patient-${String(i).padStart(3, '0')}`;
      slotTime = visitType === 'Scheduled' ? formatSlot(9 + Math.floor(queueIdx / 6), (queueIdx % 4) * 15) : '--';
    } else {
      const profile = pickDepartment(rng());
      department = profile.name;
      shift = rng() < 0.63 ? 'Morning' : 'Evening';
      visitType = 'Walk-in';
      const doc = getDoctorForDept(department, shift);
      doctorCode = doc.code;
      patientAlias = `Patient-${String(i).padStart(3, '0')}`;
    }

    const profile = DEPT_PROFILES.find((p) => p.name === department)!;
    const doc = DEPARTMENT_DIRECTORY.find((d) => d.name === department)!.doctors.find((x) => x.code === doctorCode) ??
      getDoctorForDept(department, shift);

    // Realistic arrival hour with 10 AM - 12 PM morning peak
    let arrivalHour = 10;
    if (shift === 'Morning') {
      const r = rng();
      if (r < 0.20) arrivalHour = 9;
      else if (r < 0.56) arrivalHour = 10;
      else if (r < 0.86) arrivalHour = 11;
      else arrivalHour = 12;
    } else {
      const r = rng();
      if (r < 0.35) arrivalHour = 16;
      else if (r < 0.78) arrivalHour = 17;
      else arrivalHour = 18;
    }

    const baseWait = shift === 'Morning' ? profile.baseWaitMorning : profile.baseWaitEvening;
    const peakPenalty = arrivalHour === 10 || arrivalHour === 11 ? 5 : 0;
    const scheduledDiscount = visitType === 'Scheduled' ? -4 : 3;
    const jitter = Math.round((rng() - 0.5) * 14);

    let waitTimeMins = Math.max(6, Math.min(54, baseWait + peakPenalty + scheduledDiscount + jitter));
    const consultDurationMins = Math.max(5, Math.min(18, profile.baseConsult + Math.round((rng() - 0.5) * 5)));
    const registrationMins = Math.max(3, Math.min(10, 5 + Math.round((rng() - 0.5) * 4)));

    let status: VisitStatus = 'Completed';
    let tokenNumber = `OPD-${String(i + 200).padStart(3, '0')}`;

    if (isTodayQueue) {
      const queueIdx = i - activeQueueStart; // 0..27 -> OPD-101..OPD-128
      tokenNumber = `OPD-${101 + queueIdx}`;
      if (queueIdx < 4) {
        status = 'In Consultation';
        waitTimeMins = 12 + (queueIdx % 3) * 4;
      } else if (queueIdx < 12) {
        status = 'Checked-In';
        waitTimeMins = department === 'Orthopedics' ? 34 + (queueIdx % 5) : 14 + (queueIdx % 4) * 4;
      } else {
        status = 'Waiting';
        // Ensure realistic >30m delay alerts exist in Orthopedics & General Medicine
        if (department === 'Orthopedics') {
          waitTimeMins = 33 + (queueIdx % 9);
        } else if (department === 'General Medicine') {
          waitTimeMins = 28 + (queueIdx % 8);
        } else {
          waitTimeMins = 14 + (queueIdx % 14);
        }
      }
    }

    const totalTatMins = registrationMins + waitTimeMins + consultDurationMins;
    const resolvedByAssistant = rng() < 0.74;
    const rawCsat = waitTimeMins <= 20 ? 4.7 : waitTimeMins <= 30 ? 4.2 : 3.5;
    const csatScore = Math.max(2, Math.min(5, Math.round((rawCsat + (rng() - 0.5) * 1.1) * 10) / 10));

    visits.push({
      visitId: `VIS-${String(i).padStart(3, '0')}`,
      tokenNumber,
      patientAlias,
      department,
      doctorCode: doc.code,
      doctorName: doc.name,
      visitType,
      shift,
      arrivalHour,
      slotTime,
      registrationMins,
      waitTimeMins,
      consultDurationMins,
      totalTatMins,
      status,
      resolvedByAssistant,
      csatScore,
      appointmentId: linkedApt && !isTodayQueue ? linkedApt.appointmentId : undefined,
    });
  }

  return { visits, appointments };
}

const generated = generateSyntheticData();

export const INITIAL_SYNTHETIC_VISITS: SyntheticOpdVisit[] = generated.visits;
export const INITIAL_SYNTHETIC_APPOINTMENTS: SyntheticAppointment[] = generated.appointments;
