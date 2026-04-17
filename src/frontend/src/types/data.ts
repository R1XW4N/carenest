// CareNest – shared types and data utilities

export type Role = "admin" | "guardian" | "doctor";
export type PatientStatus = "Stable" | "Monitor" | "Critical";
export type NotePriority = "normal" | "high" | "urgent";

export interface MedicineCourse {
  total: number;
  given: number;
  refillAt: number;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  room: string;
  ward: string;
  status: PatientStatus;
  doctor: string;
  nextVisit: string;
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  guardianLogin: string;
  notes: string;
  medMorning: string;
  medAfternoon: string;
  medEvening: string;
  dosesPerDay: number;
  // Per-medicine courses
  medMorningTotal: number;
  medMorningGiven: number;
  medMorningRefillAt: number;
  medAfternoonTotal: number;
  medAfternoonGiven: number;
  medAfternoonRefillAt: number;
  medEveningTotal: number;
  medEveningGiven: number;
  medEveningRefillAt: number;
  // Legacy compat
  totalPills?: number;
  pillsGiven?: number;
  refillAt?: number;
  createdAt: string;
}

export interface MedRecord {
  id: string;
  patientId: string;
  date: string;
  dose: "morning" | "afternoon" | "evening";
  taken: boolean;
  foodEaten: boolean;
  note: string;
}

export interface Schedule {
  id: string;
  patientId: string;
  doctor: string;
  date: string;
  time: string;
  type: string;
  notes: string;
  done: boolean;
}

export interface Message {
  id: string;
  patientId: string;
  from: "admin" | "guardian" | "doctor";
  text: string;
  time: string;
  date: string;
}

export interface StaffNote {
  id: string;
  patientId: string;
  author: string;
  priority: NotePriority;
  text: string;
  time: string;
  date: string;
}

export interface SosEvent {
  id: string;
  patientId: string;
  patientName: string;
  note: string;
  time: string;
  date: string;
  status: string;
  guardian: string;
}

export interface Notification {
  id: string;
  title: string;
  text: string;
  unread: boolean;
  time: string;
}

export interface DrugEntry {
  name: string;
  dose: string;
  timing: string;
  frequency: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctor: string;
  date: string;
  drugs: DrugEntry[];
  totalPills: number;
  dosesPerDay: number;
  refillAt: number;
  notes: string;
}

export interface UserRecord {
  username: string;
  pass: string;
  role: Role;
  name: string;
  fullName: string;
  specialty: string;
  avatarEmoji: string;
}

export interface CourseInfo {
  total: number;
  given: number;
  remaining: number;
  pct: number;
  daysLeft: number;
  needsRefill: boolean;
  isEmpty: boolean;
  level: "green" | "orange" | "red";
  refillAt: number;
}

// ── KEYS ──
export const KEYS = {
  patients: "cn_patients",
  medicine: "cn_medicine",
  schedules: "cn_schedules",
  messages: "cn_messages",
  notes: "cn_notes",
  sos: "cn_sos",
  notifs: "cn_notifs",
  prescriptions: "cn_prescriptions",
  users: "cn_users",
  passwords: "cn_passwords",
};

// ── STORAGE ──
export function load<T>(k: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(k) || "[]") || [];
  } catch {
    return [];
  }
}
export function save<T>(k: string, v: T[]): void {
  localStorage.setItem(k, JSON.stringify(v));
}
export function uid(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// ── DATE HELPERS ──
export function futureDate(d: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return dt.toISOString().slice(0, 10);
}
export function pastDate(d: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - d);
  return dt.toISOString().slice(0, 10);
}
export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}
export function fmtDate(d: string): string {
  if (!d) return "—";
  const dt = new Date(`${d}T00:00:00`);
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
export function fmtDateShort(d: string): string {
  if (!d) return "—";
  const dt = new Date(`${d}T00:00:00`);
  return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
export function timeNow(): string {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ── COURSE HELPERS ──
type DoseTime = "morning" | "afternoon" | "evening";

export function getCourseInfo(p: Patient, dose: DoseTime): CourseInfo {
  let total: number;
  let given: number;
  let refillAt: number;
  if (dose === "morning") {
    total = p.medMorningTotal ?? p.totalPills ?? 0;
    given = p.medMorningGiven ?? p.pillsGiven ?? 0;
    refillAt = p.medMorningRefillAt ?? p.refillAt ?? 10;
  } else if (dose === "afternoon") {
    total = p.medAfternoonTotal ?? 0;
    given = p.medAfternoonGiven ?? 0;
    refillAt = p.medAfternoonRefillAt ?? 10;
  } else {
    total = p.medEveningTotal ?? 0;
    given = p.medEveningGiven ?? 0;
    refillAt = p.medEveningRefillAt ?? 10;
  }
  const remaining = Math.max(0, total - given);
  const pct = total > 0 ? Math.round((remaining / total) * 100) : 0;
  const dosesPerDay = p.dosesPerDay || 3;
  const daysLeft =
    dosesPerDay > 0 ? Math.floor(remaining / (dosesPerDay / 3)) : 0;
  const needsRefill = total > 0 && remaining <= refillAt;
  const isEmpty = total > 0 && remaining === 0;
  const level: "green" | "orange" | "red" = isEmpty
    ? "red"
    : needsRefill
      ? "orange"
      : "green";
  return {
    total,
    given,
    remaining,
    pct,
    daysLeft,
    needsRefill,
    isEmpty,
    level,
    refillAt,
  };
}

export function decrementCourse(
  patients: Patient[],
  patientId: string,
  dose: DoseTime,
): Patient[] {
  return patients.map((p) => {
    if (p.id !== patientId) return p;
    if (dose === "morning")
      return { ...p, medMorningGiven: (p.medMorningGiven ?? 0) + 1 };
    if (dose === "afternoon")
      return { ...p, medAfternoonGiven: (p.medAfternoonGiven ?? 0) + 1 };
    return { ...p, medEveningGiven: (p.medEveningGiven ?? 0) + 1 };
  });
}

export function incrementCourse(
  patients: Patient[],
  patientId: string,
  dose: DoseTime,
): Patient[] {
  return patients.map((p) => {
    if (p.id !== patientId) return p;
    if (dose === "morning")
      return {
        ...p,
        medMorningGiven: Math.max(0, (p.medMorningGiven ?? 0) - 1),
      };
    if (dose === "afternoon")
      return {
        ...p,
        medAfternoonGiven: Math.max(0, (p.medAfternoonGiven ?? 0) - 1),
      };
    return { ...p, medEveningGiven: Math.max(0, (p.medEveningGiven ?? 0) - 1) };
  });
}

// ── STATUS COLOR ──
export function statusColor(s: string): string {
  const map: Record<string, string> = {
    Stable: "cn-badge-green",
    Monitor: "cn-badge-orange",
    Critical: "cn-badge-red",
  };
  return map[s] || "cn-badge-blue";
}
export function prioColor(p: string): string {
  const map: Record<string, string> = {
    urgent: "cn-badge-red",
    high: "cn-badge-orange",
    normal: "cn-badge-green",
  };
  return map[p] || "cn-badge-blue";
}

// ── BASE CREDS ──
export const BASE_DOCTORS: Record<string, UserRecord> = {
  "dr.anitha": {
    username: "dr.anitha",
    pass: "doc123",
    role: "doctor",
    name: "Dr. Anitha Raj",
    fullName: "Dr. Anitha Raj",
    specialty: "General Medicine",
    avatarEmoji: "👩‍⚕️",
  },
  "dr.binu": {
    username: "dr.binu",
    pass: "doc123",
    role: "doctor",
    name: "Dr. Binu Varghese",
    fullName: "Dr. Binu Varghese",
    specialty: "Geriatrics",
    avatarEmoji: "👨‍⚕️",
  },
  "dr.priya": {
    username: "dr.priya",
    pass: "doc123",
    role: "doctor",
    name: "Dr. Priya Menon",
    fullName: "Dr. Priya Menon",
    specialty: "Cardiology",
    avatarEmoji: "👩‍⚕️",
  },
};

export const BASE_CREDS: Record<string, UserRecord> = {
  admin: {
    username: "admin",
    pass: "admin123",
    role: "admin",
    name: "Admin",
    fullName: "Admin",
    specialty: "",
    avatarEmoji: "🧑‍💼",
  },
  guardian: {
    username: "guardian",
    pass: "guardian123",
    role: "guardian",
    name: "Guardian",
    fullName: "Guardian",
    specialty: "",
    avatarEmoji: "👨‍👩‍👦",
  },
  ...BASE_DOCTORS,
};

export function getAllUsers(): Record<string, UserRecord> {
  const custom = load<UserRecord>(KEYS.users);
  const merged: Record<string, UserRecord> = { ...BASE_CREDS };
  for (const u of custom) {
    merged[u.username] = u;
  }
  return merged;
}

export function getPasswords(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEYS.passwords) || "{}") || {};
  } catch {
    return {};
  }
}
export function setPassword(user: string, pass: string): void {
  const p = getPasswords();
  p[user] = pass;
  localStorage.setItem(KEYS.passwords, JSON.stringify(p));
}
export function checkPass(user: string, pass: string): boolean {
  const stored = getPasswords()[user];
  if (stored) return stored === pass;
  const creds = getAllUsers();
  return !!(creds[user] && creds[user].pass === pass);
}

// ── NOTIFICATIONS ──
export function addNotif(title: string, text: string, unread = true): void {
  const n = load<Notification>(KEYS.notifs);
  n.unshift({ id: uid(), title, text, unread, time: timeNow() });
  if (n.length > 30) n.splice(30);
  save(KEYS.notifs, n);
}

// ── SEED DATA ──
export function seedData(): void {
  if (load<Patient>(KEYS.patients).length > 0) return;
  const patients: Patient[] = [
    {
      id: uid(),
      name: "George Mathew",
      age: 78,
      gender: "Male",
      room: "Room 14 / Bed A",
      ward: "Ward B",
      status: "Stable",
      doctor: "Dr. Anitha Raj",
      nextVisit: futureDate(3),
      guardianName: "Raju Mathew",
      guardianRelation: "Son",
      guardianPhone: "+91 9876543210",
      guardianLogin: "guardian",
      notes: "Hypertension, Diabetes Type 2",
      medMorning: "Metformin 500mg, Amlodipine 5mg",
      medAfternoon: "Aspirin 75mg",
      medEvening: "Losartan 50mg",
      dosesPerDay: 3,
      medMorningTotal: 90,
      medMorningGiven: 22,
      medMorningRefillAt: 10,
      medAfternoonTotal: 90,
      medAfternoonGiven: 20,
      medAfternoonRefillAt: 10,
      medEveningTotal: 90,
      medEveningGiven: 18,
      medEveningRefillAt: 10,
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      name: "Mary Joseph",
      age: 82,
      gender: "Female",
      room: "Room 07 / Bed B",
      ward: "Ward A",
      status: "Monitor",
      doctor: "Dr. Binu Varghese",
      nextVisit: futureDate(1),
      guardianName: "Saju Joseph",
      guardianRelation: "Daughter",
      guardianPhone: "+91 9845678901",
      guardianLogin: "",
      notes: "Arthritis, Mild Dementia",
      medMorning: "Donepezil 5mg",
      medAfternoon: "Calcium 500mg",
      medEvening: "Vitamin D3",
      dosesPerDay: 3,
      medMorningTotal: 30,
      medMorningGiven: 26,
      medMorningRefillAt: 5,
      medAfternoonTotal: 30,
      medAfternoonGiven: 25,
      medAfternoonRefillAt: 5,
      medEveningTotal: 30,
      medEveningGiven: 24,
      medEveningRefillAt: 5,
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      name: "Rajan Pillai",
      age: 75,
      gender: "Male",
      room: "Room 22 / Bed C",
      ward: "Ward C",
      status: "Stable",
      doctor: "Dr. Priya Menon",
      nextVisit: futureDate(7),
      guardianName: "Rema Pillai",
      guardianRelation: "Wife",
      guardianPhone: "+91 9901234567",
      guardianLogin: "",
      notes: "Cardiac issues, post-surgery recovery",
      medMorning: "Atorvastatin 20mg",
      medAfternoon: "Clopidogrel 75mg",
      medEvening: "Bisoprolol 5mg",
      dosesPerDay: 3,
      medMorningTotal: 180,
      medMorningGiven: 48,
      medMorningRefillAt: 15,
      medAfternoonTotal: 180,
      medAfternoonGiven: 45,
      medAfternoonRefillAt: 15,
      medEveningTotal: 180,
      medEveningGiven: 42,
      medEveningRefillAt: 15,
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      name: "Thankamma Nair",
      age: 88,
      gender: "Female",
      room: "Room 03 / Bed A",
      ward: "Ward A",
      status: "Critical",
      doctor: "Dr. Anitha Raj",
      nextVisit: futureDate(0),
      guardianName: "Suresh Nair",
      guardianRelation: "Son",
      guardianPhone: "+91 9812345678",
      guardianLogin: "",
      notes: "Chronic kidney disease, dialysis 3x/week",
      medMorning: "Erythropoietin inj.",
      medAfternoon: "Iron supplements",
      medEvening: "Phosphate binders",
      dosesPerDay: 3,
      medMorningTotal: 60,
      medMorningGiven: 8,
      medMorningRefillAt: 8,
      medAfternoonTotal: 60,
      medAfternoonGiven: 7,
      medAfternoonRefillAt: 8,
      medEveningTotal: 60,
      medEveningGiven: 6,
      medEveningRefillAt: 8,
      createdAt: new Date().toISOString(),
    },
  ];
  save(KEYS.patients, patients);

  const today = todayStr();
  const meds: MedRecord[] = patients.flatMap((p) =>
    (["morning", "afternoon", "evening"] as const).map((dose) => ({
      id: uid(),
      patientId: p.id,
      date: today,
      dose,
      taken: dose !== "evening" && Math.random() > 0.3,
      foodEaten: dose !== "evening" && Math.random() > 0.2,
      note: "",
    })),
  );
  save(KEYS.medicine, meds);

  const scheds: Schedule[] = [
    {
      id: uid(),
      patientId: patients[0].id,
      doctor: "Dr. Anitha Raj",
      date: futureDate(3),
      time: "10:00",
      type: "Routine Checkup",
      notes: "Blood sugar check",
      done: false,
    },
    {
      id: uid(),
      patientId: patients[1].id,
      doctor: "Dr. Binu Varghese",
      date: futureDate(1),
      time: "11:30",
      type: "Follow-up",
      notes: "Cognitive assessment",
      done: false,
    },
    {
      id: uid(),
      patientId: patients[2].id,
      doctor: "Dr. Priya Menon",
      date: futureDate(7),
      time: "09:00",
      type: "Specialist",
      notes: "Cardiac review",
      done: false,
    },
    {
      id: uid(),
      patientId: patients[3].id,
      doctor: "Dr. Anitha Raj",
      date: futureDate(0),
      time: "08:00",
      type: "Emergency",
      notes: "Dialysis session",
      done: false,
    },
    {
      id: uid(),
      patientId: patients[0].id,
      doctor: "Dr. Anitha Raj",
      date: pastDate(7),
      time: "10:00",
      type: "Routine Checkup",
      notes: "All vitals stable",
      done: true,
    },
  ];
  save(KEYS.schedules, scheds);

  const msgs: Message[] = [
    {
      id: uid(),
      patientId: patients[0].id,
      from: "guardian",
      text: "Hello, how is my father George doing today?",
      time: "10:24 AM",
      date: today,
    },
    {
      id: uid(),
      patientId: patients[0].id,
      from: "admin",
      text: "Good morning! George is doing well. He had his morning medicine and breakfast.",
      time: "10:26 AM",
      date: today,
    },
    {
      id: uid(),
      patientId: patients[1].id,
      from: "guardian",
      text: "Is Mary eating well?",
      time: "09:10 AM",
      date: today,
    },
  ];
  save(KEYS.messages, msgs);

  const notes: StaffNote[] = [
    {
      id: uid(),
      patientId: patients[0].id,
      author: "Staff Nurse Meena",
      priority: "normal",
      text: "Patient is cooperative and in good spirits. Evening medicine to be given by 7 PM.",
      time: "08:30 AM",
      date: today,
    },
    {
      id: uid(),
      patientId: "",
      author: "Admin",
      priority: "high",
      text: "Ward B inspection tomorrow at 11 AM. All rooms to be cleaned and records updated.",
      time: "09:00 AM",
      date: today,
    },
    {
      id: uid(),
      patientId: patients[3].id,
      author: "Dr. Anitha Raj",
      priority: "urgent",
      text: "Thankamma's BP is elevated. Increase monitoring to every 2 hours.",
      time: "07:45 AM",
      date: today,
    },
  ];
  save(KEYS.notes, notes);

  addNotif(
    "🌿 Welcome to CareNest",
    "System initialized with patient records.",
    false,
  );
  addNotif(
    "💊 Medicine reminder",
    "Evening medicines due at 7 PM for all patients.",
    true,
  );
}
