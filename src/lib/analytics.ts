import {
  DEPARTMENT_DIRECTORY,
  HOSPITAL_INFO,
  type DepartmentName,
} from '../data/hospitalKnowledgeBase';
import type {
  ShiftType,
  SyntheticAppointment,
  SyntheticOpdVisit,
  VisitType,
} from '../data/syntheticOpdData';

export interface AnalyticsFilters {
  department: 'All' | DepartmentName;
  visitType: 'All' | VisitType;
  shift: 'All' | ShiftType;
}

export interface SevenOpdKpis {
  totalVisitsCount: number;
  totalAppointmentsCount: number;
  avgWaitingTimeMins: number;
  avgConsultDurationMins: number;
  avgTotalTatMins: number;
  appointmentAdherencePct: number;
  noShowRatePct: number;
  noShowCount: number;
  doctorUtilizationPct: number;
  peakHourThroughput: number;
  peakHourLabel: string;
  activeQueueCount: number;
  delayedOver30Count: number;
  queryResolutionPct: number;
  avgCsatScore: number;
}

export interface DepartmentKpiRow {
  department: DepartmentName;
  visitCount: number;
  scheduledCount: number;
  walkInCount: number;
  avgWaitMins: number;
  avgConsultMins: number;
  avgTatMins: number;
  noShowPct: number;
  activeWaiting: number;
}

export interface HourlyFootfallBucket {
  hour: number;
  label: string;
  visitCount: number;
  avgWaitMins: number;
}

export interface TokenLookupResult {
  found: boolean;
  visit?: SyntheticOpdVisit;
  departmentFloor?: string;
  departmentWing?: string;
  departmentRooms?: string;
  currentlyServingToken?: string;
  patientsAhead: number;
  estimatedWaitMins: number;
  isDelayed: boolean;
}

// Conventional Automation Rule: Flag any active token waiting > 30 mins
export function isDelayedToken(visit: SyntheticOpdVisit): boolean {
  return (
    (visit.status === 'Waiting' || visit.status === 'Checked-In') &&
    visit.waitTimeMins > HOSPITAL_INFO.delayAlertThresholdMins
  );
}

// Conventional Automation + Analytics: Token Wait-Time Lookup
export function lookupTokenStatus(
  visits: SyntheticOpdVisit[],
  rawTokenQuery: string
): TokenLookupResult {
  const normalized = rawTokenQuery.trim().toUpperCase();
  if (!normalized) {
    return { found: false, patientsAhead: 0, estimatedWaitMins: 0, isDelayed: false };
  }

  const visit = visits.find((v) => v.tokenNumber.toUpperCase() === normalized);
  if (!visit) {
    return { found: false, patientsAhead: 0, estimatedWaitMins: 0, isDelayed: false };
  }

  const deptInfo = DEPARTMENT_DIRECTORY.find((d) => d.name === visit.department);
  const deptQueue = visits.filter(
    (v) => v.department === visit.department && v.status !== 'Completed'
  );
  const serving = deptQueue.find((v) => v.status === 'In Consultation');

  let patientsAhead = 0;
  if (visit.status === 'Waiting' || visit.status === 'Checked-In') {
    const waitingList = deptQueue.filter(
      (v) => v.status === 'Waiting' || v.status === 'Checked-In'
    );
    const idx = waitingList.findIndex((v) => v.tokenNumber === visit.tokenNumber);
    patientsAhead = idx >= 0 ? idx + (serving ? 1 : 0) : 0;
  }

  // Estimate remaining wait using department avg consultation time
  const deptVisits = visits.filter((v) => v.department === visit.department);
  const avgConsult =
    deptVisits.reduce((sum, v) => sum + v.consultDurationMins, 0) /
    Math.max(1, deptVisits.length);

  const estimatedWaitMins =
    visit.status === 'Completed' || visit.status === 'In Consultation'
      ? 0
      : Math.max(5, Math.round(patientsAhead * avgConsult));

  return {
    found: true,
    visit,
    departmentFloor: deptInfo?.floor,
    departmentWing: deptInfo?.wing,
    departmentRooms: deptInfo?.rooms,
    currentlyServingToken: serving?.tokenNumber ?? 'None Active',
    patientsAhead,
    estimatedWaitMins,
    isDelayed: isDelayedToken(visit),
  };
}

// Data Analytics Engine: Computes all 7 Hospital Management KPIs
export function computeOpdAnalytics(
  visits: SyntheticOpdVisit[],
  appointments: SyntheticAppointment[],
  filters: AnalyticsFilters
): {
  kpis: SevenOpdKpis;
  departmentBreakdown: DepartmentKpiRow[];
  hourlyFootfall: HourlyFootfallBucket[];
} {
  const filteredVisits = visits.filter((v) => {
    if (filters.department !== 'All' && v.department !== filters.department) return false;
    if (filters.visitType !== 'All' && v.visitType !== filters.visitType) return false;
    if (filters.shift !== 'All' && v.shift !== filters.shift) return false;
    return true;
  });

  const filteredAppointments = appointments.filter((a) => {
    if (filters.department !== 'All' && a.department !== filters.department) return false;
    if (filters.shift !== 'All' && a.shift !== filters.shift) return false;
    return true;
  });

  const n = Math.max(1, filteredVisits.length);
  const avgWaitingTimeMins =
    Math.round(
      (filteredVisits.reduce((s, v) => s + v.waitTimeMins, 0) / n) * 10
    ) / 10;

  const avgConsultDurationMins =
    Math.round(
      (filteredVisits.reduce((s, v) => s + v.consultDurationMins, 0) / n) * 10
    ) / 10;

  const avgTotalTatMins =
    Math.round(
      (filteredVisits.reduce((s, v) => s + v.totalTatMins, 0) / n) * 10
    ) / 10;

  // KPI 4: Scheduled Appointment Adherence & No-Show Rate (from 225 scheduled appointments)
  const aptCount = Math.max(1, filteredAppointments.length);
  const noShowCount = filteredAppointments.filter((a) => a.status === 'No-Show').length;
  const attendedCount = filteredAppointments.filter(
    (a) => a.status === 'Attended' || a.status === 'Late'
  ).length;
  const noShowRatePct = Math.round((noShowCount / aptCount) * 1000) / 10;
  const appointmentAdherencePct = Math.round((attendedCount / aptCount) * 1000) / 10;

  // KPI 5: Doctor & Room Utilization Rate
  // Available OPD capacity modeled across synthetic shifts (7 hrs/day across active rooms scaled to sample)
  const totalConsultMins = filteredVisits.reduce((s, v) => s + v.consultDurationMins, 0);
  const activeDeptCount =
    filters.department === 'All' ? DEPARTMENT_DIRECTORY.length : 1;
  const shiftFactor = filters.shift === 'All' ? 1 : 0.55;
  const visitTypeFactor = filters.visitType === 'All' ? 1 : filters.visitType === 'Scheduled' ? 0.42 : 0.62;
  const availableCapacityMins = Math.max(
    1,
    activeDeptCount * 960 * shiftFactor * visitTypeFactor
  );
  const doctorUtilizationPct = Math.min(
    96,
    Math.round((totalConsultMins / availableCapacityMins) * 1000) / 10
  );

  // KPI 6: Peak-Hour Throughput & Queue Backlog
  const hourMap = new Map<number, { count: number; waitSum: number }>();
  for (let h = 9; h <= 18; h++) {
    if (h >= 13 && h <= 15) continue; // Afternoon OPD break (1 PM - 4 PM)
    hourMap.set(h, { count: 0, waitSum: 0 });
  }
  for (const v of filteredVisits) {
    const entry = hourMap.get(v.arrivalHour);
    if (entry) {
      entry.count += 1;
      entry.waitSum += v.waitTimeMins;
    }
  }

  const hourlyFootfall: HourlyFootfallBucket[] = Array.from(hourMap.entries()).map(
    ([hour, data]) => {
      const period = hour >= 12 ? 'PM' : 'AM';
      const h12 = hour > 12 ? hour - 12 : hour;
      return {
        hour,
        label: `${h12}:00 ${period}`,
        visitCount: data.count,
        avgWaitMins: data.count > 0 ? Math.round(data.waitSum / data.count) : 0,
      };
    }
  );

  let peakBucket = hourlyFootfall[0] ?? { label: '10:00 AM', visitCount: 0 };
  for (const b of hourlyFootfall) {
    if (b.visitCount > peakBucket.visitCount) peakBucket = b;
  }

  // Normalize hourly throughput to typical single-day OPD operational pace (dataset represents multi-day 500-visit study sample)
  const sampleDaysEquivalent = filters.department === 'All' ? 4 : 4;
  const peakHourThroughput = Math.max(
    1,
    Math.round(peakBucket.visitCount / sampleDaysEquivalent)
  );

  const activeQueueCount = filteredVisits.filter((v) => v.status !== 'Completed').length;
  const delayedOver30Count = filteredVisits.filter(isDelayedToken).length;

  // KPI 7: Assistant Query Resolution & Patient Experience Score (CSAT)
  const resolvedCount = filteredVisits.filter((v) => v.resolvedByAssistant).length;
  const queryResolutionPct = Math.round((resolvedCount / n) * 1000) / 10;
  const avgCsatScore =
    Math.round(
      (filteredVisits.reduce((s, v) => s + v.csatScore, 0) / n) * 100
    ) / 100;

  // Department Breakdown Table
  const departmentBreakdown: DepartmentKpiRow[] = DEPARTMENT_DIRECTORY.map((dept) => {
    const dv = filteredVisits.filter((v) => v.department === dept.name);
    const da = filteredAppointments.filter((a) => a.department === dept.name);
    const dn = Math.max(1, dv.length);
    const dNoShow = da.filter((a) => a.status === 'No-Show').length;

    return {
      department: dept.name,
      visitCount: dv.length,
      scheduledCount: dv.filter((v) => v.visitType === 'Scheduled').length,
      walkInCount: dv.filter((v) => v.visitType === 'Walk-in').length,
      avgWaitMins: dv.length
        ? Math.round((dv.reduce((s, v) => s + v.waitTimeMins, 0) / dn) * 10) / 10
        : 0,
      avgConsultMins: dv.length
        ? Math.round((dv.reduce((s, v) => s + v.consultDurationMins, 0) / dn) * 10) / 10
        : 0,
      avgTatMins: dv.length
        ? Math.round((dv.reduce((s, v) => s + v.totalTatMins, 0) / dn) * 10) / 10
        : 0,
      noShowPct: da.length ? Math.round((dNoShow / da.length) * 1000) / 10 : 0,
      activeWaiting: dv.filter((v) => v.status === 'Waiting' || v.status === 'Checked-In').length,
    };
  });

  return {
    kpis: {
      totalVisitsCount: filteredVisits.length,
      totalAppointmentsCount: filteredAppointments.length,
      avgWaitingTimeMins,
      avgConsultDurationMins,
      avgTotalTatMins,
      appointmentAdherencePct,
      noShowRatePct,
      noShowCount,
      doctorUtilizationPct,
      peakHourThroughput,
      peakHourLabel: peakBucket.label,
      activeQueueCount,
      delayedOver30Count,
      queryResolutionPct,
      avgCsatScore,
    },
    departmentBreakdown,
    hourlyFootfall,
  };
}
