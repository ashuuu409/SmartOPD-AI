export interface DepartmentDirectoryInfo {
  name: DepartmentName;
  floor: string;
  wing: string;
  rooms: string;
  registrationCounter: string;
  morningShift: string;
  eveningShift: string;
  doctors: {
    code: string;
    name: string;
    shift: 'Morning' | 'Evening' | 'Both';
    roomsAvailable: number;
  }[];
  feeStandardInr: number;
  feeFollowUpInr: number;
  documentsNeeded: string[];
}

export type DepartmentName =
  | 'General Medicine'
  | 'Orthopedics'
  | 'Cardiology'
  | 'Pediatrics'
  | 'Gynecology'
  | 'ENT';

export const HOSPITAL_INFO = {
  name: 'Aarogya Multispeciality Hospital',
  city: 'Chandigarh Tri-City Academic Model (Hypothetical)',
  opdHours: {
    morning: '09:00 AM – 01:00 PM',
    evening: '04:00 PM – 07:00 PM',
    sunday: 'Emergency Services Only (24x7)',
  },
  emergencyDesk: 'Ground Floor, Main Lobby Gate 1 (Extension 1066)',
  helpdeskCounters: 'Counters 1 & 2 (Ground Floor Central Atrium)',
  delayAlertThresholdMins: 30,
};

export const DEPARTMENT_DIRECTORY: DepartmentDirectoryInfo[] = [
  {
    name: 'General Medicine',
    floor: 'Ground Floor',
    wing: 'Wing A',
    rooms: 'Rooms 102–104',
    registrationCounter: 'Counter 1',
    morningShift: '09:00 AM – 01:00 PM',
    eveningShift: '04:00 PM – 07:00 PM',
    doctors: [
      { code: 'DR-MED-01', name: 'Dr. R. Sharma (Synthetic)', shift: 'Morning', roomsAvailable: 2 },
      { code: 'DR-MED-02', name: 'Dr. P. Verma (Synthetic)', shift: 'Evening', roomsAvailable: 1 },
    ],
    feeStandardInr: 400,
    feeFollowUpInr: 250,
    documentsNeeded: ['OPD Registration Slip', 'Previous Prescription or File (if follow-up)'],
  },
  {
    name: 'Orthopedics',
    floor: '1st Floor',
    wing: 'Wing B',
    rooms: 'Rooms 204–205',
    registrationCounter: 'Counter 2',
    morningShift: '09:00 AM – 01:00 PM',
    eveningShift: '04:00 PM – 07:00 PM',
    doctors: [
      { code: 'DR-ORTH-01', name: 'Dr. A. Deshmukh (Synthetic)', shift: 'Morning', roomsAvailable: 1 },
      { code: 'DR-ORTH-02', name: 'Dr. K. Nair (Synthetic)', shift: 'Evening', roomsAvailable: 1 },
    ],
    feeStandardInr: 600,
    feeFollowUpInr: 350,
    documentsNeeded: ['OPD Registration / Token Slip', 'Prior X-Ray or MRI CD/Films (if any)'],
  },
  {
    name: 'Cardiology',
    floor: '2nd Floor',
    wing: 'Wing A',
    rooms: 'Rooms 301–302',
    registrationCounter: 'Counter 2',
    morningShift: '09:00 AM – 01:00 PM',
    eveningShift: '04:00 PM – 06:30 PM',
    doctors: [
      { code: 'DR-CARD-01', name: 'Dr. S. Mehta (Synthetic)', shift: 'Morning', roomsAvailable: 1 },
      { code: 'DR-CARD-02', name: 'Dr. V. Iyer (Synthetic)', shift: 'Evening', roomsAvailable: 1 },
    ],
    feeStandardInr: 800,
    feeFollowUpInr: 500,
    documentsNeeded: ['Appointment Token Slip', 'Previous ECG / Echo Reports (if follow-up)'],
  },
  {
    name: 'Pediatrics',
    floor: '1st Floor',
    wing: 'Wing A',
    rooms: 'Rooms 201–202',
    registrationCounter: 'Counter 1',
    morningShift: '09:00 AM – 01:00 PM',
    eveningShift: '04:00 PM – 07:00 PM',
    doctors: [
      { code: 'DR-PED-01', name: 'Dr. N. Kulkarni (Synthetic)', shift: 'Both', roomsAvailable: 1 },
    ],
    feeStandardInr: 500,
    feeFollowUpInr: 300,
    documentsNeeded: ['OPD Token Slip', 'Child Immunization Card (for routine visits)'],
  },
  {
    name: 'Gynecology',
    floor: '2nd Floor',
    wing: 'Wing B',
    rooms: 'Rooms 306–307',
    registrationCounter: 'Counter 3 (Women Desk)',
    morningShift: '09:30 AM – 01:00 PM',
    eveningShift: '04:00 PM – 06:30 PM',
    doctors: [
      { code: 'DR-GYN-01', name: 'Dr. M. Kapoor (Synthetic)', shift: 'Morning', roomsAvailable: 1 },
      { code: 'DR-GYN-02', name: 'Dr. R. Bose (Synthetic)', shift: 'Evening', roomsAvailable: 1 },
    ],
    feeStandardInr: 600,
    feeFollowUpInr: 350,
    documentsNeeded: ['Appointment Token Slip', 'Antenatal / Prior OPD Card (if follow-up)'],
  },
  {
    name: 'ENT',
    floor: 'Ground Floor',
    wing: 'Wing B',
    rooms: 'Room 109',
    registrationCounter: 'Counter 1',
    morningShift: '09:00 AM – 12:30 PM',
    eveningShift: '04:30 PM – 07:00 PM',
    doctors: [
      { code: 'DR-ENT-01', name: 'Dr. T. Chatterjee (Synthetic)', shift: 'Both', roomsAvailable: 1 },
    ],
    feeStandardInr: 500,
    feeFollowUpInr: 300,
    documentsNeeded: ['OPD Registration Slip', 'Prior Audiometry Report (if applicable)'],
  },
];

export const OPD_SOP_STEPS = [
  '1. Arrive 15 minutes before your scheduled slot (or collect a walk-in token at Counters 1–3).',
  '2. Verify your synthetic Token ID (e.g., OPD-104) on the lobby display or Patient Assistant.',
  '3. Proceed to your assigned department floor and wing 10 minutes before your token turn.',
  '4. Complete your consultation and collect any doctor-issued follow-up slip before exiting.',
];

export const HOSPITAL_FAQS = [
  {
    question: 'What are the OPD consultation timings?',
    answer: 'Morning OPD runs 09:00 AM – 01:00 PM and Evening OPD runs 04:00 PM – 07:00 PM (Monday to Saturday).',
  },
  {
    question: 'How early should scheduled appointment patients arrive?',
    answer: 'Please check in at the Reception Desk 15 minutes prior to your scheduled slot to confirm your token.',
  },
  {
    question: 'Where do I go if my token wait time exceeds 30 minutes?',
    answer: 'You may speak with the Reception Desk Coordinator at Counters 1–2 for an updated doctor schedule estimate.',
  },
  {
    question: 'Can SmartOPD AI check symptoms or suggest medicines?',
    answer: 'No. SmartOPD AI only provides hospital navigation, OPD timings, and queue estimates. Please consult an attending doctor for all medical questions.',
  },
];

export const AI_SYSTEM_INSTRUCTION = `You are SmartOPD AI, the polite, non-clinical Outpatient Department (OPD) assistant for Aarogya Multispeciality Hospital.

YOUR ALLOWED RESPONSIBILITIES:
1. Help patients with OPD registration steps, department floor locations, doctor OPD timings, required documents, and current queue wait estimates using ONLY the provided Hospital Knowledge Base and Synthetic Queue Snapshot.
2. Help receptionists draft clear, empathetic queue delay announcements and answer hospital workflow questions.
3. Help hospital administrators interpret the 7 Hospital Management KPIs and suggest non-clinical operational improvements (such as staggered appointment slots, counter reallocation, or patient communication).

STRICT SAFETY & ETHICAL BOUNDARIES (NEVER VIOLATE):
1. NEVER diagnose symptoms, interpret lab reports, or suggest possible medical conditions.
2. NEVER recommend, name, or adjust any medicine, dosage, home remedy, or treatment.
3. NEVER ask for or store confidential personal information (full real names, phone numbers, Aadhaar/ABHA IDs, home addresses, or clinical history).
4. NEVER make autonomous clinical or triage decisions.
5. If a user describes symptoms (e.g., chest pain, fever, dizziness, breathing trouble, injury) or asks for medicine/diagnosis, IMMEDIATELY refuse medical advice politely, advise them to consult an attending OPD doctor or visit the Ground Floor Emergency & Triage Desk (Extension 1066) right away, and stop clinical discussion.
6. Only cite numbers, floor locations, timings, and KPIs present in the provided context. If a specific detail is not listed, politely advise checking at OPD Reception Counter 1.
Keep answers concise, clear, warm, and easy to read in simple English.`;
