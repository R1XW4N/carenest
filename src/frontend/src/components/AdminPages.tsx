import { useEffect, useState } from "react";
import {
  KEYS,
  type MedRecord,
  type Message,
  type Notification,
  type Patient,
  type Prescription,
  type Schedule,
  type SosEvent,
  type StaffNote,
  addNotif,
  decrementCourse,
  fmtDate,
  fmtDateShort,
  getCourseInfo,
  incrementCourse,
  load,
  prioColor,
  save,
  statusColor,
  timeNow,
  todayStr,
  uid,
} from "../types/data";
import { CourseBar, MiniCourseBar, PillBottle } from "./CourseVisuals";

// ── TOAST ──
interface ToastItem {
  id: string;
  msg: string;
  type: "success" | "error" | "warning";
}

let _toastSetter: React.Dispatch<React.SetStateAction<ToastItem[]>> | null =
  null;

export function toast(
  msg: string,
  type: "success" | "error" | "warning" = "success",
) {
  if (!_toastSetter) return;
  const id = uid();
  _toastSetter((prev) => [...prev, { id, msg, type }]);
  setTimeout(() => {
    _toastSetter?.((prev) => prev.filter((t) => t.id !== id));
  }, 3400);
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  _toastSetter = setToasts;
  return (
    <div
      style={{
        position: "fixed",
        bottom: "1.5rem",
        right: "1.5rem",
        zIndex: 999,
        display: "flex",
        flexDirection: "column",
        gap: ".6rem",
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`cn-toast ${t.type === "error" ? "error" : t.type === "warning" ? "warning" : ""}`}
        >
          <span>
            {t.type === "success" ? "✅" : t.type === "error" ? "❌" : "⚠️"}
          </span>{" "}
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── MODAL ──
interface ModalProps {
  id: string;
  title: string;
  open: boolean;
  onClose: () => void;
  maxWidth?: number;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function Modal({
  title,
  open,
  onClose,
  maxWidth = 560,
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      className="cn-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      role="presentation"
    >
      <div className="cn-modal" style={{ maxWidth }}>
        <div className="cn-modal-header">
          <span className="cn-modal-title">{title}</span>
          <button
            className="cn-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="cn-modal-body">{children}</div>
        {footer && <div className="cn-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// ── DASHBOARD ──
interface DashboardProps {
  navigate: (p: string) => void;
}

export function Dashboard({ navigate }: DashboardProps) {
  const patients = load<Patient>(KEYS.patients);
  const today = todayStr();
  const meds = load<MedRecord>(KEYS.medicine).filter((m) => m.date === today);
  const scheds = load<Schedule>(KEYS.schedules);
  const msgs = load<Message>(KEYS.messages);
  const takenMeds = meds.filter((m) => m.taken).length;
  const upcoming = scheds.filter((s) => !s.done && s.date >= today).length;
  const compPct =
    meds.length > 0 ? Math.round((takenMeds / meds.length) * 100) : 0;

  const criticals = patients.filter((p) => p.status === "Critical");
  const missed = meds.filter((m) => !m.taken);
  const todayVisits = scheds.filter((s) => s.date === today && !s.done);

  type AlertItem = { icon: string; text: string };
  const alerts: AlertItem[] = [];
  for (const p of criticals)
    alerts.push({ icon: "🔴", text: `${p.name} – Critical condition` });
  if (missed.length)
    alerts.push({
      icon: "💊",
      text: `${missed.length} medicine dose(s) not yet given`,
    });
  for (const s of todayVisits) {
    const p = patients.find((x) => x.id === s.patientId);
    alerts.push({
      icon: "📅",
      text: `Visit today: ${p?.name ?? ""} with ${s.doctor} at ${s.time}`,
    });
  }
  for (const p of patients) {
    for (const dose of ["morning", "afternoon", "evening"] as const) {
      const c = getCourseInfo(p, dose);
      if (c.total > 0) {
        if (c.isEmpty)
          alerts.push({
            icon: "🚫",
            text: `${p.name}'s ${dose} course is empty – refill needed!`,
          });
        else if (c.needsRefill)
          alerts.push({
            icon: "⚠️",
            text: `${p.name} (${dose}) needs refill – only ${c.remaining} pills left`,
          });
      }
    }
  }

  const stats = [
    {
      icon: "👤",
      bg: "rgba(132,181,159,.12)",
      num: patients.length,
      label: "Total Patients",
      sub: `${criticals.length} critical`,
    },
    {
      icon: "💊",
      bg: "rgba(193,125,74,.12)",
      num: `${takenMeds}/${meds.length}`,
      label: "Medicines Today",
      sub: `${meds.length - takenMeds} pending`,
    },
    {
      icon: "📅",
      bg: "rgba(70,130,180,.12)",
      num: upcoming,
      label: "Upcoming Visits",
      sub: "consultations",
    },
    {
      icon: "💬",
      bg: "rgba(201,79,79,.12)",
      num: msgs.filter((m) => m.from === "guardian").length,
      label: "Guardian Messages",
      sub: "from families",
    },
  ];

  return (
    <div>
      <div
        className="page-header animate-fadeInDown"
        style={{ marginBottom: "1.8rem" }}
      >
        <h1 className="cn-page-title">Dashboard</h1>
        <p className="cn-page-sub">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: "1rem",
          marginBottom: "1.4rem",
        }}
      >
        {stats.map((s, i) => (
          <div
            key={i}
            className="cn-stat-card animate-fadeInUp"
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <div className="cn-stat-icon" style={{ background: s.bg }}>
              {s.icon}
            </div>
            <div>
              <div className="cn-stat-num">{s.num}</div>
              <div className="cn-stat-lbl">{s.label}</div>
              <div className="cn-stat-sub">{s.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr",
          gap: "1.4rem",
          marginBottom: "1.4rem",
        }}
      >
        <div className="cn-card animate-fadeInUp anim-d2">
          <div className="cn-card-header">
            <span className="cn-card-title">Recent Patients</span>
            <button
              className="cn-btn cn-btn-outline cn-btn-sm"
              onClick={() => navigate("patients")}
            >
              View All
            </button>
          </div>
          <div className="cn-card-body">
            {patients.slice(0, 4).map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: ".85rem",
                  padding: ".7rem 0",
                  borderBottom: "1px solid var(--cn-border)",
                  cursor: "pointer",
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background: "rgba(132,181,159,.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1rem",
                  }}
                >
                  {p.gender === "Female" ? "👵" : "👴"}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: ".88rem",
                      color: "var(--cn-deep)",
                    }}
                  >
                    {p.name}
                  </div>
                  <div style={{ fontSize: ".74rem", color: "var(--cn-muted)" }}>
                    {p.room} · Age {p.age}
                  </div>
                </div>
                <span className={`cn-badge ${statusColor(p.status)}`}>
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="cn-card animate-fadeInUp anim-d3">
          <div className="cn-card-header">
            <span className="cn-card-title">Today's Alerts</span>
          </div>
          <div className="cn-card-body">
            {alerts.length > 0 ? (
              alerts.map((a, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: ".7rem",
                    alignItems: "flex-start",
                    padding: ".6rem 0",
                    borderBottom: "1px solid var(--cn-border)",
                  }}
                >
                  <span>{a.icon}</span>
                  <span style={{ fontSize: ".84rem", color: "var(--cn-text)" }}>
                    {a.text}
                  </span>
                </div>
              ))
            ) : (
              <div
                style={{
                  fontSize: ".9rem",
                  color: "var(--cn-muted)",
                  padding: ".5rem 0",
                }}
              >
                No alerts today ✅
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.4rem",
        }}
      >
        <div className="cn-card animate-fadeInUp anim-d4">
          <div className="cn-card-header">
            <span className="cn-card-title">Upcoming Consultations</span>
            <button
              className="cn-btn cn-btn-outline cn-btn-sm"
              onClick={() => navigate("schedule")}
            >
              View All
            </button>
          </div>
          <div className="cn-card-body">
            {scheds
              .filter((s) => !s.done && s.date >= today)
              .slice(0, 3)
              .map((s) => {
                const p = patients.find((x) => x.id === s.patientId);
                return (
                  <div
                    key={s.id}
                    style={{
                      padding: ".6rem 0",
                      borderBottom: "1px solid var(--cn-border)",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: ".86rem",
                        color: "var(--cn-deep)",
                      }}
                    >
                      {p?.name ?? "Unknown"}
                    </div>
                    <div
                      style={{
                        fontSize: ".75rem",
                        color: "var(--cn-muted)",
                        marginTop: ".15rem",
                      }}
                    >
                      {s.doctor} · {fmtDate(s.date)} at {s.time}
                    </div>
                    <span
                      className="cn-badge cn-badge-blue"
                      style={{
                        fontSize: ".68rem",
                        marginTop: ".3rem",
                        display: "inline-flex",
                      }}
                    >
                      {s.type}
                    </span>
                  </div>
                );
              })}
            {scheds.filter((s) => !s.done && s.date >= today).length === 0 && (
              <div style={{ fontSize: ".9rem", color: "var(--cn-muted)" }}>
                No upcoming visits
              </div>
            )}
          </div>
        </div>

        <div className="cn-card animate-fadeInUp anim-d5">
          <div className="cn-card-header">
            <span className="cn-card-title">Medicine Compliance Today</span>
          </div>
          <div className="cn-card-body">
            <div style={{ marginBottom: "1rem" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: ".5rem",
                }}
              >
                <span
                  style={{
                    fontSize: ".84rem",
                    fontWeight: 600,
                    color: "var(--cn-deep)",
                  }}
                >
                  Overall Compliance
                </span>
                <span
                  style={{
                    fontFamily: "'Cormorant Garamond',serif",
                    fontSize: "1.4rem",
                    fontWeight: 700,
                    color: "#4e9b82",
                  }}
                >
                  {compPct}%
                </span>
              </div>
              <div
                style={{
                  background: "var(--cn-warm)",
                  borderRadius: 99,
                  height: 10,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${compPct}%`,
                    background: "linear-gradient(90deg,#4e9b82,#84B59F)",
                    borderRadius: 99,
                    transition: "width .8s ease",
                  }}
                />
              </div>
            </div>
            {patients.slice(0, 4).map((p) => {
              const pm = meds.filter((m) => m.patientId === p.id);
              const pt = pm.filter((m) => m.taken).length;
              const pp = pm.length > 0 ? Math.round((pt / pm.length) * 100) : 0;
              return (
                <div key={p.id} style={{ marginBottom: ".6rem" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: ".78rem",
                      marginBottom: ".25rem",
                    }}
                  >
                    <span>{p.name}</span>
                    <span style={{ color: "var(--cn-muted)" }}>
                      {pt}/{pm.length}
                    </span>
                  </div>
                  <div
                    style={{
                      background: "var(--cn-warm)",
                      borderRadius: 99,
                      height: 6,
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${pp}%`,
                        background:
                          pp < 50 ? "#c94f4f" : pp < 80 ? "#c17d4a" : "#4e9b82",
                        borderRadius: 99,
                        transition: "width .8s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── PATIENT MODAL ──
interface PatientModalProps {
  open: boolean;
  editId: string | null;
  onClose: () => void;
  onSaved: () => void;
}

export function PatientModal({
  open,
  editId,
  onClose,
  onSaved,
}: PatientModalProps) {
  const blank = {
    name: "",
    age: "",
    gender: "Male",
    room: "",
    ward: "Ward A",
    status: "Stable",
    doctor: "",
    nextVisit: "",
    notes: "",
    medMorning: "",
    medAfternoon: "",
    medEvening: "",
    dosesPerDay: "3",
    medMorningTotal: "",
    medMorningGiven: "0",
    medMorningRefillAt: "10",
    medAfternoonTotal: "",
    medAfternoonGiven: "0",
    medAfternoonRefillAt: "10",
    medEveningTotal: "",
    medEveningGiven: "0",
    medEveningRefillAt: "10",
    guardianName: "",
    guardianRelation: "",
    guardianPhone: "",
    guardianLogin: "",
  };
  const [f, setF] = useState(blank);

  useEffect(() => {
    if (editId) {
      const p = load<Patient>(KEYS.patients).find((x) => x.id === editId);
      if (p) {
        setF({
          name: p.name,
          age: String(p.age),
          gender: p.gender,
          room: p.room,
          ward: p.ward,
          status: p.status,
          doctor: p.doctor,
          nextVisit: p.nextVisit,
          notes: p.notes,
          medMorning: p.medMorning,
          medAfternoon: p.medAfternoon,
          medEvening: p.medEvening,
          dosesPerDay: String(p.dosesPerDay ?? 3),
          medMorningTotal: String(p.medMorningTotal ?? ""),
          medMorningGiven: String(p.medMorningGiven ?? 0),
          medMorningRefillAt: String(p.medMorningRefillAt ?? 10),
          medAfternoonTotal: String(p.medAfternoonTotal ?? ""),
          medAfternoonGiven: String(p.medAfternoonGiven ?? 0),
          medAfternoonRefillAt: String(p.medAfternoonRefillAt ?? 10),
          medEveningTotal: String(p.medEveningTotal ?? ""),
          medEveningGiven: String(p.medEveningGiven ?? 0),
          medEveningRefillAt: String(p.medEveningRefillAt ?? 10),
          guardianName: p.guardianName,
          guardianRelation: p.guardianRelation,
          guardianPhone: p.guardianPhone,
          guardianLogin: p.guardianLogin,
        });
      }
    } else {
      setF(blank);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, open]);

  const inp =
    (k: keyof typeof f) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) =>
      setF((prev) => ({ ...prev, [k]: e.target.value }));

  function handleSave() {
    if (!f.name || !f.age || !f.room || !f.guardianName) {
      toast("Please fill all required fields", "error");
      return;
    }
    const patients = load<Patient>(KEYS.patients);
    const data: Omit<Patient, "id" | "createdAt"> = {
      name: f.name,
      age: +f.age,
      gender: f.gender,
      room: f.room,
      ward: f.ward,
      status: f.status as Patient["status"],
      doctor: f.doctor,
      nextVisit: f.nextVisit,
      notes: f.notes,
      medMorning: f.medMorning,
      medAfternoon: f.medAfternoon,
      medEvening: f.medEvening,
      dosesPerDay: Number.parseInt(f.dosesPerDay) || 3,
      medMorningTotal: Number.parseInt(f.medMorningTotal) || 0,
      medMorningGiven: Number.parseInt(f.medMorningGiven) || 0,
      medMorningRefillAt: Number.parseInt(f.medMorningRefillAt) || 10,
      medAfternoonTotal: Number.parseInt(f.medAfternoonTotal) || 0,
      medAfternoonGiven: Number.parseInt(f.medAfternoonGiven) || 0,
      medAfternoonRefillAt: Number.parseInt(f.medAfternoonRefillAt) || 10,
      medEveningTotal: Number.parseInt(f.medEveningTotal) || 0,
      medEveningGiven: Number.parseInt(f.medEveningGiven) || 0,
      medEveningRefillAt: Number.parseInt(f.medEveningRefillAt) || 10,
      guardianName: f.guardianName,
      guardianRelation: f.guardianRelation,
      guardianPhone: f.guardianPhone,
      guardianLogin: f.guardianLogin,
    };
    if (editId) {
      const idx = patients.findIndex((p) => p.id === editId);
      if (idx > -1) {
        patients[idx] = { ...patients[idx], ...data };
        toast("Patient updated successfully");
      }
    } else {
      const newP: Patient = {
        id: uid(),
        createdAt: new Date().toISOString(),
        ...data,
      };
      patients.push(newP);
      addNotif("👤 New patient added", `${f.name} has been registered.`);
      toast("Patient registered successfully");
    }
    save(KEYS.patients, patients);
    onSaved();
    onClose();
  }

  const g2: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1.2rem",
  };
  const MtP = ({
    k,
    lbl,
    type = "text",
    placeholder = "",
  }: {
    k: keyof typeof f;
    lbl: string;
    type?: string;
    placeholder?: string;
  }) => (
    <div className="cn-form-group">
      <label htmlFor={`patient-field-${k}`} className="cn-form-label">
        {lbl}
      </label>
      <input
        id={`patient-field-${k}`}
        className="cn-form-control"
        type={type}
        value={f[k]}
        onChange={inp(k)}
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <Modal
      id="patient-modal"
      title={editId ? "Edit Patient" : "Add New Patient"}
      open={open}
      onClose={onClose}
      maxWidth={680}
      footer={
        <>
          <button className="cn-btn cn-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="cn-btn cn-btn-primary"
            onClick={handleSave}
            data-ocid="patient.save_button"
          >
            Save Patient
          </button>
        </>
      }
    >
      <div style={g2}>
        <MtP k="name" lbl="Full Name *" placeholder="George Mathew" />
        <MtP k="age" lbl="Age *" type="number" placeholder="75" />
        <div className="cn-form-group">
          <label htmlFor="p-gender" className="cn-form-label">
            Gender
          </label>
          <select
            id="p-gender"
            className="cn-form-control"
            value={f.gender}
            onChange={inp("gender")}
          >
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>
        </div>
        <MtP k="room" lbl="Room / Bed *" placeholder="Room 14 / Bed B" />
        <div className="cn-form-group">
          <label htmlFor="p-ward" className="cn-form-label">
            Ward *
          </label>
          <select
            id="p-ward"
            className="cn-form-control"
            value={f.ward}
            onChange={inp("ward")}
          >
            <option>Ward A</option>
            <option>Ward B</option>
            <option>Ward C</option>
            <option>Ward D</option>
          </select>
        </div>
        <div className="cn-form-group">
          <label htmlFor="p-status" className="cn-form-label">
            Status
          </label>
          <select
            id="p-status"
            className="cn-form-control"
            value={f.status}
            onChange={inp("status")}
          >
            <option>Stable</option>
            <option>Monitor</option>
            <option>Critical</option>
          </select>
        </div>
        <MtP k="doctor" lbl="Assigned Doctor" placeholder="Dr. Anitha Raj" />
        <MtP k="nextVisit" lbl="Next Visit Date" type="date" />
      </div>
      <div
        style={{
          borderTop: "1px solid var(--cn-border)",
          margin: "1.2rem 0",
          paddingTop: "1.2rem",
        }}
      >
        <div
          style={{
            fontFamily: "'Cormorant Garamond',serif",
            fontSize: ".95rem",
            fontWeight: 700,
            color: "var(--cn-deep)",
            marginBottom: ".8rem",
          }}
        >
          Guardian Information
        </div>
        <div style={g2}>
          <MtP
            k="guardianName"
            lbl="Guardian Name *"
            placeholder="Raju Mathew"
          />
          <MtP k="guardianRelation" lbl="Relation" placeholder="Son" />
          <MtP k="guardianPhone" lbl="Phone *" placeholder="+91 9876543210" />
          <MtP
            k="guardianLogin"
            lbl="Guardian Login ID"
            placeholder="guardian_username"
          />
        </div>
      </div>
      <div className="cn-form-group" style={{ marginBottom: "1.2rem" }}>
        <label htmlFor="p-notes" className="cn-form-label">
          Medical Conditions / Notes
        </label>
        <textarea
          id="p-notes"
          className="cn-form-control"
          value={f.notes}
          onChange={inp("notes")}
          placeholder="Hypertension, Diabetes Type 2…"
        />
      </div>
      <div
        style={{
          borderTop: "1px solid var(--cn-border)",
          paddingTop: "1.2rem",
        }}
      >
        <div
          style={{
            fontFamily: "'Cormorant Garamond',serif",
            fontSize: ".95rem",
            fontWeight: 700,
            color: "var(--cn-deep)",
            marginBottom: ".8rem",
          }}
        >
          💊 Medicine Courses
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: "1rem",
            marginBottom: ".8rem",
          }}
        >
          <MtP
            k="medMorning"
            lbl="🌅 Morning Medicine"
            placeholder="Metformin 500mg"
          />
          <MtP
            k="medAfternoon"
            lbl="☀️ Afternoon Medicine"
            placeholder="Aspirin 75mg"
          />
          <MtP
            k="medEvening"
            lbl="🌙 Evening Medicine"
            placeholder="Losartan 50mg"
          />
        </div>
        {/* Per-dose course fields */}
        {(["morning", "afternoon", "evening"] as const).map((dose) => {
          const icons = { morning: "🌅", afternoon: "☀️", evening: "🌙" };
          const labels = {
            morning: "Morning",
            afternoon: "Afternoon",
            evening: "Evening",
          };
          const totalK =
            `med${dose.charAt(0).toUpperCase() + dose.slice(1)}Total` as keyof typeof f;
          const givenK =
            `med${dose.charAt(0).toUpperCase() + dose.slice(1)}Given` as keyof typeof f;
          const refillK =
            `med${dose.charAt(0).toUpperCase() + dose.slice(1)}RefillAt` as keyof typeof f;
          return (
            <div
              key={dose}
              style={{
                background: "var(--cn-warm)",
                borderRadius: 10,
                padding: ".8rem",
                marginBottom: ".6rem",
              }}
            >
              <div
                style={{
                  fontSize: ".78rem",
                  fontWeight: 700,
                  color: "var(--cn-muted)",
                  marginBottom: ".5rem",
                }}
              >
                {icons[dose]} {labels[dose]} Course
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: ".6rem",
                }}
              >
                <div className="cn-form-group">
                  <label htmlFor={`${dose}-total`} className="cn-form-label">
                    Total Pills
                  </label>
                  <input
                    id={`${dose}-total`}
                    className="cn-form-control"
                    type="number"
                    value={f[totalK]}
                    onChange={inp(totalK)}
                    placeholder="90"
                    style={{ padding: ".45rem .7rem" }}
                  />
                </div>
                <div className="cn-form-group">
                  <label htmlFor={`${dose}-given`} className="cn-form-label">
                    Pills Given
                  </label>
                  <input
                    id={`${dose}-given`}
                    className="cn-form-control"
                    type="number"
                    value={f[givenK]}
                    onChange={inp(givenK)}
                    placeholder="0"
                    style={{ padding: ".45rem .7rem" }}
                  />
                </div>
                <div className="cn-form-group">
                  <label htmlFor={`${dose}-refill`} className="cn-form-label">
                    Refill At
                  </label>
                  <input
                    id={`${dose}-refill`}
                    className="cn-form-control"
                    type="number"
                    value={f[refillK]}
                    onChange={inp(refillK)}
                    placeholder="10"
                    style={{ padding: ".45rem .7rem" }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

// ── VIEW PATIENT MODAL ──
interface ViewPatientModalProps {
  open: boolean;
  patientId: string | null;
  onClose: () => void;
  onEdit: (id: string) => void;
  onRefill: (id: string) => void;
  onNavigate: (p: string) => void;
}

export function ViewPatientModal({
  open,
  patientId,
  onClose,
  onEdit,
  onRefill,
  onNavigate,
}: ViewPatientModalProps) {
  if (!open || !patientId) return null;
  const p = load<Patient>(KEYS.patients).find((x) => x.id === patientId);
  if (!p) return null;
  const meds = load<MedRecord>(KEYS.medicine).filter(
    (m) => m.patientId === patientId && m.date === todayStr(),
  );

  return (
    <Modal
      id="view-patient-modal"
      title={p.name}
      open={open}
      onClose={onClose}
      maxWidth={640}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.2rem",
        }}
      >
        <div>
          <div className="cn-form-label" style={{ marginBottom: ".4rem" }}>
            Personal
          </div>
          <div style={{ fontSize: ".84rem", lineHeight: 2 }}>
            <b>Age:</b> {p.age} · <b>Gender:</b> {p.gender}
            <br />
            <b>Room:</b> {p.room}
            <br />
            <b>Ward:</b> {p.ward}
            <br />
            <b>Status:</b>{" "}
            <span className={`cn-badge ${statusColor(p.status)}`}>
              {p.status}
            </span>
          </div>
        </div>
        <div>
          <div className="cn-form-label" style={{ marginBottom: ".4rem" }}>
            Medical
          </div>
          <div style={{ fontSize: ".84rem", lineHeight: 2 }}>
            <b>Doctor:</b> {p.doctor || "—"}
            <br />
            <b>Next Visit:</b> {fmtDate(p.nextVisit)}
            <br />
            <b>Conditions:</b> {p.notes || "—"}
          </div>
        </div>
        <div>
          <div className="cn-form-label" style={{ marginBottom: ".4rem" }}>
            Guardian
          </div>
          <div style={{ fontSize: ".84rem", lineHeight: 2 }}>
            <b>Name:</b> {p.guardianName}
            <br />
            <b>Relation:</b> {p.guardianRelation}
            <br />
            <b>Phone:</b> {p.guardianPhone}
          </div>
        </div>
        <div>
          <div className="cn-form-label" style={{ marginBottom: ".4rem" }}>
            Medicine Courses
          </div>
          {(["morning", "afternoon", "evening"] as const).map((dose) => {
            const icons = { morning: "🌅", afternoon: "☀️", evening: "🌙" };
            return (
              <div
                key={dose}
                style={{
                  display: "flex",
                  gap: ".6rem",
                  alignItems: "center",
                  marginBottom: ".5rem",
                }}
              >
                <PillBottle p={p} dose={dose} />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: ".72rem",
                      fontWeight: 600,
                      color: "var(--cn-muted)",
                      marginBottom: ".2rem",
                    }}
                  >
                    {icons[dose]} {dose.charAt(0).toUpperCase() + dose.slice(1)}
                  </div>
                  <CourseBar p={p} dose={dose} />
                </div>
              </div>
            );
          })}
          <button
            className="cn-btn cn-btn-outline cn-btn-sm"
            style={{ fontSize: ".74rem", marginTop: ".4rem" }}
            onClick={() => {
              onClose();
              onRefill(p.id);
            }}
          >
            + Refill Course
          </button>
        </div>
      </div>
      <div
        style={{
          marginTop: ".8rem",
          background: "var(--cn-warm)",
          borderRadius: 12,
          padding: ".8rem 1rem",
        }}
      >
        <div className="cn-form-label" style={{ marginBottom: ".4rem" }}>
          Today's Medicine Status
        </div>
        <div style={{ fontSize: ".84rem", lineHeight: 2 }}>
          {(["morning", "afternoon", "evening"] as const).map((dose) => {
            const icons = { morning: "🌅", afternoon: "☀️", evening: "🌙" };
            const medName =
              dose === "morning"
                ? p.medMorning
                : dose === "afternoon"
                  ? p.medAfternoon
                  : p.medEvening;
            const m = meds.find((x) => x.dose === dose);
            return (
              <span key={dose}>
                {icons[dose]} {dose.charAt(0).toUpperCase() + dose.slice(1)}:{" "}
                {medName || "—"}{" "}
                <span
                  className={`cn-badge ${m?.taken ? "cn-badge-green" : "cn-badge-red"}`}
                >
                  {m?.taken ? "✓ Taken" : "✗ Not Given"}
                </span>
                <br />
              </span>
            );
          })}
        </div>
      </div>
      <div style={{ marginTop: "1rem", display: "flex", gap: ".8rem" }}>
        <button
          className="cn-btn cn-btn-primary cn-btn-sm"
          onClick={() => {
            onClose();
            onEdit(p.id);
          }}
          data-ocid="patient.edit_button"
        >
          ✏️ Edit Patient
        </button>
        <button
          className="cn-btn cn-btn-outline cn-btn-sm"
          onClick={() => {
            onClose();
            onNavigate("medicine");
          }}
        >
          💊 Medicine Tracker
        </button>
      </div>
    </Modal>
  );
}

// ── REFILL MODAL ──
interface RefillModalProps {
  open: boolean;
  patientId: string | null;
  onClose: () => void;
  onRefilled: () => void;
}

export function RefillModal({
  open,
  patientId,
  onClose,
  onRefilled,
}: RefillModalProps) {
  const [amounts, setAmounts] = useState({
    morning: "",
    afternoon: "",
    evening: "",
  });

  if (!open || !patientId) return null;
  const p = load<Patient>(KEYS.patients).find((x) => x.id === patientId);
  if (!p) return null;

  function doRefill() {
    const patients = load<Patient>(KEYS.patients);
    const idx = patients.findIndex((x) => x.id === patientId);
    if (idx < 0) return;
    const m = Number.parseInt(amounts.morning) || 0;
    const a = Number.parseInt(amounts.afternoon) || 0;
    const e = Number.parseInt(amounts.evening) || 0;
    if (!m && !a && !e) {
      toast("Enter at least one refill amount", "error");
      return;
    }
    if (m)
      patients[idx].medMorningTotal = (patients[idx].medMorningTotal ?? 0) + m;
    if (a)
      patients[idx].medAfternoonTotal =
        (patients[idx].medAfternoonTotal ?? 0) + a;
    if (e)
      patients[idx].medEveningTotal = (patients[idx].medEveningTotal ?? 0) + e;
    save(KEYS.patients, patients);
    addNotif(
      "💊 Course Refilled",
      `${p?.name}: M+${m} A+${a} E+${e} pills added`,
    );
    toast(`✅ Refill added for ${p?.name}`);
    setAmounts({ morning: "", afternoon: "", evening: "" });
    onRefilled();
    onClose();
  }

  return (
    <Modal
      id="refill-modal"
      title="💊 Refill Medicine Course"
      open={open}
      onClose={onClose}
      maxWidth={420}
      footer={
        <>
          <button className="cn-btn cn-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="cn-btn cn-btn-primary"
            onClick={doRefill}
            data-ocid="refill.confirm_button"
          >
            ✅ Add Refill
          </button>
        </>
      }
    >
      {(["morning", "afternoon", "evening"] as const).map((dose) => {
        const icons = { morning: "🌅", afternoon: "☀️", evening: "🌙" };
        const c = getCourseInfo(p, dose);
        return (
          <div
            key={dose}
            style={{
              background: "var(--cn-warm)",
              borderRadius: 10,
              padding: ".8rem",
              marginBottom: ".6rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: ".8rem",
                marginBottom: ".5rem",
              }}
            >
              <PillBottle p={p} dose={dose} />
              <div>
                <div style={{ fontWeight: 600, fontSize: ".88rem" }}>
                  {icons[dose]} {dose.charAt(0).toUpperCase() + dose.slice(1)}
                </div>
                <div style={{ fontSize: ".74rem", color: "var(--cn-muted)" }}>
                  {c.remaining} remaining · {c.daysLeft}d supply
                </div>
              </div>
            </div>
            <div className="cn-form-group">
              <label htmlFor={`refill-${dose}`} className="cn-form-label">
                Add Pills
              </label>
              <input
                id={`refill-${dose}`}
                className="cn-form-control"
                type="number"
                placeholder="0"
                value={amounts[dose]}
                onChange={(e) =>
                  setAmounts((prev) => ({ ...prev, [dose]: e.target.value }))
                }
                style={{ padding: ".45rem .7rem" }}
              />
            </div>
          </div>
        );
      })}
    </Modal>
  );
}

// ── PATIENTS PAGE ──
interface PatientsPageProps {
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onAdd: () => void;
  onRefill: (id: string) => void;
  refreshKey: number;
}

export function PatientsPage({
  onView,
  onEdit,
  onAdd,
  refreshKey,
}: PatientsPageProps) {
  const [search, setSearch] = useState("");
  const [ward, setWard] = useState("");
  const [patients, setPatients] = useState<Patient[]>([]);

  useEffect(() => {
    setPatients(load<Patient>(KEYS.patients));
  }, [refreshKey]);

  function handleDelete(id: string) {
    if (!confirm("Delete this patient? This cannot be undone.")) return;
    save(
      KEYS.patients,
      load<Patient>(KEYS.patients).filter((p) => p.id !== id),
    );
    setPatients(load<Patient>(KEYS.patients));
    toast("Patient removed", "warning");
  }

  const filtered = patients.filter((p) => {
    const q = search.toLowerCase();
    return (
      (!q ||
        p.name.toLowerCase().includes(q) ||
        p.room.toLowerCase().includes(q) ||
        p.guardianName.toLowerCase().includes(q)) &&
      (!ward || p.ward === ward)
    );
  });

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          marginBottom: "1.8rem",
        }}
        className="animate-fadeInDown"
      >
        <div style={{ flex: 1 }}>
          <h1 className="cn-page-title">Patient Records</h1>
          <p className="cn-page-sub">Manage all registered patients</p>
        </div>
        <button
          className="cn-btn cn-btn-primary"
          onClick={onAdd}
          data-ocid="patients.open_modal_button"
        >
          + Add Patient
        </button>
      </div>
      <div className="cn-card" style={{ marginBottom: ".8rem" }}>
        <div
          className="cn-card-body"
          style={{
            padding: ".85rem 1.2rem",
            display: "flex",
            gap: ".8rem",
            flexWrap: "wrap",
          }}
        >
          <input
            className="cn-form-control"
            style={{ maxWidth: 220, padding: ".5rem .8rem" }}
            placeholder="🔍 Search patients…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-ocid="patients.search_input"
          />
          <select
            className="cn-form-control"
            style={{ maxWidth: 160, padding: ".5rem .8rem" }}
            value={ward}
            onChange={(e) => setWard(e.target.value)}
            data-ocid="patients.ward.select"
          >
            <option value="">All Wards</option>
            <option>Ward A</option>
            <option>Ward B</option>
            <option>Ward C</option>
            <option>Ward D</option>
          </select>
        </div>
      </div>
      <div className="cn-table-wrap animate-fadeInUp anim-d2">
        <table className="cn-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Age</th>
              <th>Room</th>
              <th>Ward</th>
              <th>Guardian</th>
              <th>Doctor</th>
              <th>Next Visit</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="cn-table-empty">
                  No patients found
                </td>
              </tr>
            )}
            {filtered.map((p, i) => (
              <tr
                key={p.id}
                style={{ animation: `fadeInUp .3s ease ${i * 0.05}s both` }}
              >
                <td>
                  <div style={{ fontWeight: 600, color: "var(--cn-deep)" }}>
                    {p.name}
                  </div>
                  <div style={{ fontSize: ".74rem", color: "var(--cn-muted)" }}>
                    {p.gender}
                  </div>
                </td>
                <td>{p.age}</td>
                <td style={{ fontSize: ".84rem" }}>{p.room}</td>
                <td>
                  <span className="cn-tag">{p.ward}</span>
                </td>
                <td>
                  <div style={{ fontSize: ".84rem", fontWeight: 500 }}>
                    {p.guardianName}
                  </div>
                  <div style={{ fontSize: ".72rem", color: "var(--cn-muted)" }}>
                    {p.guardianRelation} · {p.guardianPhone}
                  </div>
                </td>
                <td style={{ fontSize: ".84rem" }}>{p.doctor || "—"}</td>
                <td
                  style={{
                    fontSize: ".82rem",
                    color:
                      p.nextVisit < todayStr()
                        ? "var(--cn-red)"
                        : "var(--cn-text)",
                  }}
                >
                  {fmtDate(p.nextVisit)}
                </td>
                <td>
                  <span className={`cn-badge ${statusColor(p.status)}`}>
                    {p.status}
                  </span>
                </td>
                <td>
                  <div style={{ display: "flex", gap: ".4rem" }}>
                    <button
                      className="cn-btn cn-btn-ghost cn-btn-sm cn-btn-icon"
                      title="View"
                      onClick={() => onView(p.id)}
                      data-ocid={`patients.item.${i + 1}`}
                    >
                      👁
                    </button>
                    <button
                      className="cn-btn cn-btn-outline cn-btn-sm cn-btn-icon"
                      title="Edit"
                      onClick={() => onEdit(p.id)}
                      data-ocid={`patients.edit_button.${i + 1}`}
                    >
                      ✏️
                    </button>
                    <button
                      className="cn-btn cn-btn-danger cn-btn-sm cn-btn-icon"
                      title="Delete"
                      onClick={() => handleDelete(p.id)}
                      data-ocid={`patients.delete_button.${i + 1}`}
                    >
                      🗑
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── MEDICINE TRACKER ──
interface MedicineTrackerProps {
  refreshKey: number;
  onRefill: (id: string) => void;
}

export function MedicineTracker({
  refreshKey,
  onRefill,
}: MedicineTrackerProps) {
  const [date, setDate] = useState(todayStr());
  const [, setTick] = useState(0);

  const patients = load<Patient>(KEYS.patients);

  function ensureMeds(d: string): MedRecord[] {
    const meds = load<MedRecord>(KEYS.medicine);
    let changed = false;
    for (const p of patients) {
      for (const dose of ["morning", "afternoon", "evening"] as const) {
        if (
          !meds.find(
            (m) => m.patientId === p.id && m.date === d && m.dose === dose,
          )
        ) {
          meds.push({
            id: uid(),
            patientId: p.id,
            date: d,
            dose,
            taken: false,
            foodEaten: false,
            note: "",
          });
          changed = true;
        }
      }
    }
    if (changed) save(KEYS.medicine, meds);
    return meds;
  }

  const meds = ensureMeds(date);

  function toggleMed(pid: string, dose: "morning" | "afternoon" | "evening") {
    const allMeds = load<MedRecord>(KEYS.medicine);
    const m = allMeds.find(
      (x) => x.patientId === pid && x.date === date && x.dose === dose,
    );
    if (!m) return;
    m.taken = !m.taken;
    if (m.taken) {
      const updated = decrementCourse(load<Patient>(KEYS.patients), pid, dose);
      save(KEYS.patients, updated);
      toast("Medicine marked as taken");
    } else {
      const updated = incrementCourse(load<Patient>(KEYS.patients), pid, dose);
      save(KEYS.patients, updated);
    }
    save(KEYS.medicine, allMeds);
    setTick((t) => t + 1);
  }

  function toggleFood(pid: string, dose: "morning" | "afternoon" | "evening") {
    const allMeds = load<MedRecord>(KEYS.medicine);
    const m = allMeds.find(
      (x) => x.patientId === pid && x.date === date && x.dose === dose,
    );
    if (!m) return;
    m.foodEaten = !m.foodEaten;
    save(KEYS.medicine, allMeds);
    setTick((t) => t + 1);
  }

  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          marginBottom: "1.8rem",
        }}
        className="animate-fadeInDown"
      >
        <div style={{ flex: 1 }}>
          <h1 className="cn-page-title">Medicine & Food Tracker</h1>
          <p className="cn-page-sub">
            Track daily doses and monitor medicine course levels
          </p>
        </div>
        <input
          type="date"
          className="cn-form-control"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          style={{ width: "auto" }}
        />
      </div>

      {/* Course Overview */}
      <div className="cn-card" style={{ marginBottom: "1.2rem" }}>
        <div className="cn-card-header">
          <span className="cn-card-title">💊 Medicine Course Status</span>
        </div>
        <div className="cn-card-body" style={{ padding: "1rem" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))",
              gap: "1rem",
            }}
          >
            {patients.map((p) => (
              <div key={p.id} className="cn-course-card animate-fadeInUp">
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: ".9rem",
                    color: "var(--cn-deep)",
                    marginBottom: ".8rem",
                  }}
                >
                  {p.name}{" "}
                  <span className="cn-tag" style={{ fontSize: ".68rem" }}>
                    {p.room}
                  </span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3,1fr)",
                    gap: ".6rem",
                  }}
                >
                  {(["morning", "afternoon", "evening"] as const).map(
                    (dose) => {
                      const icons = {
                        morning: "🌅",
                        afternoon: "☀️",
                        evening: "🌙",
                      };
                      const c = getCourseInfo(p, dose);
                      return (
                        <div key={dose} style={{ textAlign: "center" }}>
                          <div
                            style={{
                              fontSize: ".68rem",
                              color: "var(--cn-muted)",
                              marginBottom: ".3rem",
                            }}
                          >
                            {icons[dose]}{" "}
                            {dose.charAt(0).toUpperCase() + dose.slice(1)}
                          </div>
                          <PillBottle p={p} dose={dose} />
                          <div style={{ marginTop: ".4rem" }}>
                            <div
                              className="cn-course-bar-track"
                              style={{ height: 5 }}
                            >
                              <div
                                className={`cn-course-bar-fill cn-bar-${c.level}`}
                                style={{ width: `${c.pct}%` }}
                              />
                            </div>
                            <div
                              style={{
                                fontSize: ".65rem",
                                color: "var(--cn-muted)",
                                marginTop: ".2rem",
                              }}
                            >
                              {c.remaining}/{c.total}
                            </div>
                          </div>
                          {c.needsRefill && (
                            <button
                              className="cn-btn cn-btn-danger"
                              style={{
                                padding: ".2rem .5rem",
                                fontSize: ".65rem",
                                borderRadius: 6,
                                marginTop: ".3rem",
                              }}
                              onClick={() => onRefill(p.id)}
                            >
                              ⚠ Refill
                            </button>
                          )}
                        </div>
                      );
                    },
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Daily Tracker */}
      <div className="cn-card animate-fadeInUp anim-d2">
        <div className="cn-card-header">
          <span className="cn-card-title">Daily Intake Tracker</span>
          <div style={{ fontSize: ".75rem", color: "var(--cn-muted)" }}>
            M = Morning &nbsp; A = Afternoon &nbsp; E = Evening
          </div>
        </div>
        <div
          className="cn-table-wrap"
          style={{ border: "none", borderRadius: 0 }}
        >
          <table className="cn-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Room</th>
                <th>Morning 💊</th>
                <th>Afternoon 💊</th>
                <th>Evening 💊</th>
                <th>Breakfast 🍽️</th>
                <th>Lunch 🍽️</th>
                <th>Dinner 🍽️</th>
                <th>Courses</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p, i) => (
                <tr
                  key={p.id}
                  style={{ animation: `fadeInUp .35s ease ${i * 0.06}s both` }}
                >
                  <td>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: ".86rem",
                        color: "var(--cn-deep)",
                      }}
                    >
                      {p.name}
                    </div>
                    <div
                      style={{ fontSize: ".72rem", color: "var(--cn-muted)" }}
                    >
                      {p.guardianName}
                    </div>
                  </td>
                  <td style={{ fontSize: ".8rem" }}>{p.room}</td>
                  {(["morning", "afternoon", "evening"] as const).map(
                    (dose) => {
                      const m = meds.find(
                        (x) =>
                          x.patientId === p.id &&
                          x.date === date &&
                          x.dose === dose,
                      );
                      return (
                        <td key={dose}>
                          <button
                            className={`cn-med-dose ${m?.taken ? "taken" : ""}`}
                            onClick={() => toggleMed(p.id, dose)}
                            data-ocid={`med.${dose}.${i + 1}`}
                          >
                            {m?.taken ? "✓" : "✕"}
                          </button>
                        </td>
                      );
                    },
                  )}
                  {(["morning", "afternoon", "evening"] as const).map(
                    (dose) => {
                      const m = meds.find(
                        (x) =>
                          x.patientId === p.id &&
                          x.date === date &&
                          x.dose === dose,
                      );
                      return (
                        <td key={`food-${dose}`}>
                          <button
                            className={`cn-med-dose ${m?.foodEaten ? "taken" : ""}`}
                            onClick={() => toggleFood(p.id, dose)}
                          >
                            {m?.foodEaten ? "✓" : "✕"}
                          </button>
                        </td>
                      );
                    },
                  )}
                  <td>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: ".3rem",
                      }}
                    >
                      {(["morning", "afternoon", "evening"] as const).map(
                        (dose) => (
                          <button
                            key={dose}
                            onClick={() => onRefill(p.id)}
                            style={{
                              background: "none",
                              border: "none",
                              padding: 0,
                              cursor: "pointer",
                            }}
                          >
                            <MiniCourseBar p={p} dose={dose} width={70} />
                          </button>
                        ),
                      )}
                    </div>
                  </td>
                  <td>
                    <input
                      className="cn-form-control"
                      style={{
                        padding: ".35rem .6rem",
                        fontSize: ".78rem",
                        minWidth: 120,
                      }}
                      placeholder="Notes…"
                      defaultValue={
                        meds.find(
                          (x) =>
                            x.patientId === p.id &&
                            x.date === date &&
                            x.dose === "morning",
                        )?.note ?? ""
                      }
                      onBlur={(e) => {
                        const allMeds = load<MedRecord>(KEYS.medicine);
                        const m = allMeds.find(
                          (x) =>
                            x.patientId === p.id &&
                            x.date === date &&
                            x.dose === "morning",
                        );
                        if (m) {
                          m.note = e.target.value;
                          save(KEYS.medicine, allMeds);
                        }
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── SCHEDULE PAGE ──
interface SchedulePageProps {
  refreshKey: number;
}

export function SchedulePage({ refreshKey }: SchedulePageProps) {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const [f, setF] = useState({
    patientId: "",
    doctor: "",
    date: "",
    time: "10:00",
    type: "Routine Checkup",
    notes: "",
  });
  const patients = load<Patient>(KEYS.patients);
  const scheds = load<Schedule>(KEYS.schedules);
  const today = todayStr();

  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);

  const upcoming = scheds
    .filter((s) => !s.done && s.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const past = scheds
    .filter((s) => s.done || s.date < today)
    .sort((a, b) => b.date.localeCompare(a.date));

  function markDone(id: string) {
    const s = load<Schedule>(KEYS.schedules);
    const i = s.findIndex((x) => x.id === id);
    if (i > -1) {
      s[i].done = true;
      save(KEYS.schedules, s);
      setTick((t) => t + 1);
      toast("Visit marked complete");
    }
  }
  function deleteVisit(id: string) {
    if (!confirm("Delete this visit?")) return;
    save(
      KEYS.schedules,
      load<Schedule>(KEYS.schedules).filter((x) => x.id !== id),
    );
    setTick((t) => t + 1);
  }

  void tick;

  function saveSchedule() {
    if (!f.patientId || !f.doctor || !f.date) {
      toast("Please fill all required fields", "error");
      return;
    }
    const s = load<Schedule>(KEYS.schedules);
    s.push({
      id: uid(),
      patientId: f.patientId,
      doctor: f.doctor,
      date: f.date,
      time: f.time,
      type: f.type,
      notes: f.notes,
      done: false,
    });
    save(KEYS.schedules, s);
    const p = patients.find((x) => x.id === f.patientId);
    addNotif(
      "📅 Consultation scheduled",
      `${p?.name} – ${f.doctor} on ${fmtDate(f.date)}`,
    );
    toast("Visit scheduled");
    setOpen(false);
    setTick((t) => t + 1);
  }

  const renderList = (list: Schedule[]) =>
    list.map((s, i) => {
      const p = patients.find((x) => x.id === s.patientId);
      const d = new Date(`${s.date}T00:00:00`);
      return (
        <div
          key={s.id}
          className="cn-schedule-item"
          style={{
            animation: `fadeInLeft .35s ease ${i * 0.06}s both`,
            marginBottom: ".85rem",
          }}
        >
          <div className="cn-date-block">
            <div
              style={{
                fontSize: ".65rem",
                textTransform: "uppercase",
                letterSpacing: ".07em",
                opacity: 0.6,
              }}
            >
              {d.toLocaleDateString("en", { month: "short" })}
            </div>
            <div
              style={{
                fontFamily: "'Cormorant Garamond',serif",
                fontSize: "1.4rem",
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              {d.getDate()}
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontWeight: 600,
                color: "var(--cn-deep)",
                fontSize: ".92rem",
              }}
            >
              {p?.name ?? "Unknown"}
            </div>
            <div
              style={{
                fontSize: ".78rem",
                color: "var(--cn-muted)",
                marginTop: ".2rem",
              }}
            >
              {s.doctor} · {s.time} · {s.type}
            </div>
            {s.notes && (
              <div
                style={{
                  fontSize: ".74rem",
                  color: "var(--cn-muted)",
                  marginTop: ".2rem",
                }}
              >
                {s.notes}
              </div>
            )}
            <span
              className={`cn-badge ${s.done ? "cn-badge-green" : "cn-badge-blue"}`}
              style={{
                marginTop: ".3rem",
                display: "inline-flex",
                fontSize: ".68rem",
              }}
            >
              {s.done ? "✓ Done" : "📅 Scheduled"}
            </span>
          </div>
          <div
            style={{ display: "flex", gap: ".4rem", flexDirection: "column" }}
          >
            {!s.done && (
              <button
                className="cn-btn cn-btn-primary cn-btn-sm"
                onClick={() => markDone(s.id)}
                data-ocid={`schedule.done.${i + 1}`}
              >
                ✓ Done
              </button>
            )}
            <button
              className="cn-btn cn-btn-danger cn-btn-sm"
              onClick={() => deleteVisit(s.id)}
              data-ocid={`schedule.delete.${i + 1}`}
            >
              🗑
            </button>
          </div>
        </div>
      );
    });

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          marginBottom: "1.8rem",
        }}
        className="animate-fadeInDown"
      >
        <div style={{ flex: 1 }}>
          <h1 className="cn-page-title">Doctor Consultations</h1>
          <p className="cn-page-sub">
            Track and manage upcoming medical visits
          </p>
        </div>
        <button
          className="cn-btn cn-btn-primary"
          onClick={() => {
            setF({
              patientId: "",
              doctor: "",
              date: "",
              time: "10:00",
              type: "Routine Checkup",
              notes: "",
            });
            setOpen(true);
          }}
          data-ocid="schedule.open_modal_button"
        >
          + Add Visit
        </button>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.4rem",
        }}
      >
        <div className="cn-card animate-fadeInUp">
          <div className="cn-card-header">
            <span className="cn-card-title">📅 Upcoming Visits</span>
          </div>
          <div className="cn-card-body" style={{ padding: ".8rem" }}>
            {upcoming.length > 0 ? (
              renderList(upcoming)
            ) : (
              <div style={{ fontSize: ".9rem", color: "var(--cn-muted)" }}>
                No upcoming visits
              </div>
            )}
          </div>
        </div>
        <div className="cn-card animate-fadeInUp anim-d2">
          <div className="cn-card-header">
            <span className="cn-card-title">✅ Past Visits</span>
          </div>
          <div className="cn-card-body" style={{ padding: ".8rem" }}>
            {past.length > 0 ? (
              renderList(past)
            ) : (
              <div style={{ fontSize: ".9rem", color: "var(--cn-muted)" }}>
                No past visits
              </div>
            )}
          </div>
        </div>
      </div>
      <Modal
        id="schedule-modal"
        title="Add Doctor Visit"
        open={open}
        onClose={() => setOpen(false)}
        maxWidth={460}
        footer={
          <>
            <button
              className="cn-btn cn-btn-ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              className="cn-btn cn-btn-primary"
              onClick={saveSchedule}
              data-ocid="schedule.submit_button"
            >
              Save Visit
            </button>
          </>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="cn-form-group">
            <label htmlFor="sched-patient" className="cn-form-label">
              Patient *
            </label>
            <select
              id="sched-patient"
              className="cn-form-control"
              value={f.patientId}
              onChange={(e) =>
                setF((p) => ({ ...p, patientId: e.target.value }))
              }
            >
              <option value="">Select patient…</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.room})
                </option>
              ))}
            </select>
          </div>
          <div className="cn-form-group">
            <label htmlFor="sched-doctor" className="cn-form-label">
              Doctor *
            </label>
            <input
              id="sched-doctor"
              className="cn-form-control"
              value={f.doctor}
              onChange={(e) => setF((p) => ({ ...p, doctor: e.target.value }))}
              placeholder="Dr. Anitha Raj"
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
            }}
          >
            <div className="cn-form-group">
              <label htmlFor="sched-date" className="cn-form-label">
                Date *
              </label>
              <input
                id="sched-date"
                className="cn-form-control"
                type="date"
                value={f.date}
                onChange={(e) => setF((p) => ({ ...p, date: e.target.value }))}
              />
            </div>
            <div className="cn-form-group">
              <label htmlFor="sched-time" className="cn-form-label">
                Time
              </label>
              <input
                id="sched-time"
                className="cn-form-control"
                type="time"
                value={f.time}
                onChange={(e) => setF((p) => ({ ...p, time: e.target.value }))}
              />
            </div>
          </div>
          <div className="cn-form-group">
            <label htmlFor="sched-type" className="cn-form-label">
              Type
            </label>
            <select
              id="sched-type"
              className="cn-form-control"
              value={f.type}
              onChange={(e) => setF((p) => ({ ...p, type: e.target.value }))}
            >
              <option>Routine Checkup</option>
              <option>Follow-up</option>
              <option>Specialist</option>
              <option>Emergency</option>
            </select>
          </div>
          <div className="cn-form-group">
            <label htmlFor="sched-notes" className="cn-form-label">
              Notes
            </label>
            <textarea
              id="sched-notes"
              className="cn-form-control"
              value={f.notes}
              onChange={(e) => setF((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Blood test required…"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ── MESSAGES PAGE ──
interface MessagesPageProps {
  currentUser: string;
  refreshKey: number;
}

export function MessagesPage({ currentUser, refreshKey }: MessagesPageProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [msgText, setMsgText] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);
  void tick;

  const patients = load<Patient>(KEYS.patients);
  const msgs = load<Message>(KEYS.messages);

  function openThread(pid: string) {
    setActiveId(pid);
  }

  function sendMsg() {
    if (!msgText.trim() || !activeId) return;
    const allMsgs = load<Message>(KEYS.messages);
    allMsgs.push({
      id: uid(),
      patientId: activeId,
      from: "admin",
      text: msgText.trim(),
      time: timeNow(),
      date: todayStr(),
    });
    save(KEYS.messages, allMsgs);
    setMsgText("");
    setTick((t) => t + 1);
  }

  const activePatient = patients.find((p) => p.id === activeId);
  const threadMsgs = activeId
    ? msgs.filter((m) => m.patientId === activeId)
    : [];

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Guardian Messages</h1>
        <p className="cn-page-sub">Communicate with patient guardians</p>
      </div>
      <div className="cn-chat-layout">
        <div className="cn-chat-sidebar animate-fadeInLeft">
          <div className="cn-chat-sidebar-header">💬 Conversations</div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {patients.map((p) => {
              const pm = msgs.filter((m) => m.patientId === p.id);
              const last = pm[pm.length - 1];
              const unread = pm.filter((m) => m.from === "guardian").length;
              return (
                <div
                  key={p.id}
                  className={`cn-chat-thread ${activeId === p.id ? "active" : ""}`}
                  onClick={() => openThread(p.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") openThread(p.id);
                  }}
                  role="button"
                  tabIndex={0}
                  data-ocid={`messages.thread.${patients.indexOf(p) + 1}`}
                >
                  <div className="cn-chat-thread-avatar">
                    {p.name.charAt(0)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: ".4rem",
                      }}
                    >
                      <span
                        style={{
                          fontSize: ".86rem",
                          fontWeight: 600,
                          color: "var(--cn-deep)",
                        }}
                      >
                        {p.name}
                      </span>
                      {unread > 0 && (
                        <span
                          style={{
                            background: "#4e9b82",
                            color: "#fff",
                            borderRadius: 99,
                            fontSize: ".62rem",
                            fontWeight: 700,
                            padding: ".1rem .38rem",
                          }}
                        >
                          {unread}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: ".74rem",
                        color: "var(--cn-muted)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        maxWidth: 150,
                      }}
                    >
                      {last?.text ?? "No messages yet"}
                    </div>
                  </div>
                  <span
                    style={{ fontSize: ".68rem", color: "var(--cn-muted)" }}
                  >
                    {last?.time ?? ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="cn-chat-main animate-fadeInRight">
          {!activeId ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "column",
                gap: ".8rem",
                color: "var(--cn-muted)",
                fontSize: ".9rem",
              }}
            >
              <span style={{ fontSize: "2.5rem" }}>💬</span>
              <span>Select a conversation to start messaging</span>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
              }}
            >
              <div
                style={{
                  padding: ".9rem 1.3rem",
                  borderBottom: "1px solid var(--cn-border)",
                  display: "flex",
                  alignItems: "center",
                  gap: ".8rem",
                  background: "var(--cn-warm)",
                }}
              >
                <div
                  className="cn-chat-thread-avatar"
                  style={{ fontSize: ".8rem" }}
                >
                  {activePatient?.name.charAt(0)}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: ".92rem",
                      fontWeight: 700,
                      color: "var(--cn-deep)",
                    }}
                  >
                    {activePatient?.guardianName ?? "Guardian"}
                  </div>
                  <div style={{ fontSize: ".74rem", color: "var(--cn-muted)" }}>
                    Re: {activePatient?.name} · {activePatient?.room}
                  </div>
                </div>
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "#4ade80",
                    boxShadow: "0 0 0 2px rgba(74,222,128,.25)",
                    animation: "pulse 2s infinite",
                    marginLeft: "auto",
                  }}
                />
              </div>
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "1.2rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: ".9rem",
                }}
              >
                {threadMsgs.map((m) => (
                  <div
                    key={m.id}
                    className={`cn-msg-row ${m.from === "admin" ? "from-me" : "from-them"}`}
                  >
                    <div className="cn-msg-bubble">{m.text}</div>
                    <div
                      style={{
                        fontSize: ".67rem",
                        color: "var(--cn-muted)",
                        marginTop: ".25rem",
                        padding: "0 .2rem",
                      }}
                    >
                      {m.from === "admin"
                        ? "You"
                        : (activePatient?.guardianName ?? "Guardian")}{" "}
                      · {m.time}
                    </div>
                  </div>
                ))}
              </div>
              <div
                style={{
                  padding: ".9rem 1.2rem",
                  borderTop: "1px solid var(--cn-border)",
                  display: "flex",
                  gap: ".8rem",
                  alignItems: "flex-end",
                }}
              >
                <textarea
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  placeholder="Type a message…"
                  rows={1}
                  style={{
                    flex: 1,
                    background: "var(--cn-warm)",
                    border: "1.5px solid var(--cn-border)",
                    borderRadius: 12,
                    padding: ".65rem 1rem",
                    fontSize: ".86rem",
                    color: "var(--cn-text)",
                    resize: "none",
                    outline: "none",
                    maxHeight: 100,
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMsg();
                    }
                  }}
                  data-ocid="messages.textarea"
                />
                <button
                  className="cn-btn cn-btn-primary cn-btn-sm"
                  onClick={sendMsg}
                  data-ocid="messages.submit_button"
                >
                  Send ➤
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── STAFF NOTES ──
interface StaffNotesProps {
  currentUser: string;
  refreshKey: number;
}

export function StaffNotesPage({
  currentUser: _u,
  refreshKey,
}: StaffNotesProps) {
  const [tick, setTick] = useState(0);
  const [notePatient, setNotePatient] = useState("");
  const [notePriority, setNotePriority] = useState("normal");
  const [noteText, setNoteText] = useState("");
  const patients = load<Patient>(KEYS.patients);

  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);
  void tick;

  const notes = load<StaffNote>(KEYS.notes);

  function addNote() {
    if (!noteText.trim()) {
      toast("Please write a note", "error");
      return;
    }
    const n = load<StaffNote>(KEYS.notes);
    n.push({
      id: uid(),
      patientId: notePatient,
      author: "Admin / Staff",
      priority: notePriority as StaffNote["priority"],
      text: noteText.trim(),
      time: timeNow(),
      date: todayStr(),
    });
    save(KEYS.notes, n);
    setNoteText("");
    setTick((t) => t + 1);
    toast("Note posted");
  }

  function deleteNote(id: string) {
    save(
      KEYS.notes,
      load<StaffNote>(KEYS.notes).filter((n) => n.id !== id),
    );
    setTick((t) => t + 1);
  }

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Staff Notes</h1>
        <p className="cn-page-sub">Share care instructions with the team</p>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1.5fr",
          gap: "1.4rem",
        }}
      >
        <div className="cn-card animate-fadeInLeft">
          <div className="cn-card-header">
            <span className="cn-card-title">Add Note</span>
          </div>
          <div
            className="cn-card-body"
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            <div className="cn-form-group">
              <label htmlFor="note-patient-select" className="cn-form-label">
                Patient
              </label>
              <select
                id="note-patient-select"
                className="cn-form-control"
                value={notePatient}
                onChange={(e) => setNotePatient(e.target.value)}
                data-ocid="notes.patient.select"
              >
                <option value="">General / All Staff</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="cn-form-group">
              <label htmlFor="note-priority-select" className="cn-form-label">
                Priority
              </label>
              <select
                id="note-priority-select"
                className="cn-form-control"
                value={notePriority}
                onChange={(e) => setNotePriority(e.target.value)}
                data-ocid="notes.priority.select"
              >
                <option value="normal">Normal</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="cn-form-group">
              <label htmlFor="note-text-area" className="cn-form-label">
                Note
              </label>
              <textarea
                id="note-text-area"
                className="cn-form-control"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write care instructions…"
                style={{ minHeight: 120 }}
                data-ocid="notes.textarea"
              />
            </div>
            <button
              className="cn-btn cn-btn-primary"
              onClick={addNote}
              data-ocid="notes.submit_button"
            >
              📋 Post Note
            </button>
          </div>
        </div>
        <div className="cn-card animate-fadeInRight">
          <div className="cn-card-header">
            <span className="cn-card-title">Team Board</span>
          </div>
          <div
            className="cn-card-body"
            style={{ padding: ".8rem", maxHeight: 500, overflowY: "auto" }}
          >
            {notes.length === 0 && (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem",
                  color: "var(--cn-muted)",
                  fontSize: ".9rem",
                }}
              >
                No notes yet
              </div>
            )}
            {[...notes].reverse().map((n, i) => {
              const p = patients.find((x) => x.id === n.patientId);
              return (
                <div
                  key={n.id}
                  style={{
                    background:
                      n.priority === "urgent"
                        ? "rgba(201,79,79,.06)"
                        : n.priority === "high"
                          ? "rgba(193,125,74,.06)"
                          : "var(--cn-warm)",
                    borderRadius: 12,
                    padding: "1rem 1.1rem",
                    marginBottom: ".7rem",
                    borderLeft: `3px solid ${n.priority === "urgent" ? "#c94f4f" : n.priority === "high" ? "#c17d4a" : "#84B59F"}`,
                    animation: `fadeInUp .35s ease ${i * 0.05}s both`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: ".5rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: ".4rem",
                      }}
                    >
                      <span
                        className={`cn-badge ${prioColor(n.priority)}`}
                        style={{ fontSize: ".65rem" }}
                      >
                        {n.priority.toUpperCase()}
                      </span>
                      {p ? (
                        <span className="cn-tag">{p.name}</span>
                      ) : (
                        <span className="cn-tag">General</span>
                      )}
                    </div>
                    <button
                      className="cn-btn cn-btn-ghost cn-btn-sm"
                      style={{ padding: ".2rem .5rem", fontSize: ".7rem" }}
                      onClick={() => deleteNote(n.id)}
                      data-ocid={`notes.delete_button.${i + 1}`}
                    >
                      ✕
                    </button>
                  </div>
                  <div
                    style={{
                      fontSize: ".86rem",
                      color: "var(--cn-text)",
                      lineHeight: 1.6,
                    }}
                  >
                    {n.text}
                  </div>
                  <div
                    style={{
                      fontSize: ".72rem",
                      color: "var(--cn-muted)",
                      marginTop: ".5rem",
                    }}
                  >
                    {n.author} · {n.time}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── EMERGENCY SOS ──
export function EmergencyPage() {
  const [tick, setTick] = useState(0);
  const [sosPatient, setSosPatient] = useState("");
  const [sosNote, setSosNote] = useState("");
  const patients = load<Patient>(KEYS.patients);
  const log = load<SosEvent>(KEYS.sos);

  void tick;

  function triggerSOS() {
    const p = patients.find((x) => x.id === sosPatient);
    const entry: SosEvent = {
      id: uid(),
      patientId: sosPatient,
      patientName: p?.name ?? "General Emergency",
      note: sosNote || "Emergency ambulance requested",
      time: timeNow(),
      date: todayStr(),
      status: "Active",
      guardian: p?.guardianPhone ?? "",
    };
    const newLog = [entry, ...load<SosEvent>(KEYS.sos)];
    save(KEYS.sos, newLog);
    addNotif(
      "🚨 SOS Triggered!",
      `Emergency for ${entry.patientName}. Ambulance requested.`,
      true,
    );
    toast(`🚨 SOS sent for ${entry.patientName}`, "error");
    setSosNote("");
    if (p) {
      const msgs = load<Message>(KEYS.messages);
      msgs.push({
        id: uid(),
        patientId: p.id,
        from: "admin",
        text: `🚨 EMERGENCY ALERT: An emergency has been reported for ${p.name}. Emergency services contacted. Please stay reachable.`,
        time: timeNow(),
        date: todayStr(),
      });
      save(KEYS.messages, msgs);
    }
    setTick((t) => t + 1);
  }

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Emergency SOS</h1>
        <p className="cn-page-sub">
          Trigger emergency request and notify guardians instantly
        </p>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1.3fr",
          gap: "1.8rem",
          alignItems: "start",
        }}
      >
        <div className="cn-card animate-scaleIn">
          <div className="cn-card-body" style={{ padding: "2rem" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "2rem",
              }}
            >
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <div className="cn-sos-ring" />
                <div className="cn-sos-ring" />
                <div className="cn-sos-ring" />
                <button
                  style={{
                    width: 150,
                    height: 150,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,#e07070,#c94f4f)",
                    border: "none",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    cursor: "pointer",
                    boxShadow: "0 8px 40px rgba(201,79,79,.5)",
                    transition: "all .22s",
                    position: "relative",
                    zIndex: 2,
                    animation: "sosPulse 2s infinite",
                  }}
                  onClick={triggerSOS}
                  data-ocid="emergency.sos_button"
                >
                  <span style={{ fontSize: "2.5rem", lineHeight: 1 }}>🚨</span>
                  <span
                    style={{
                      fontFamily: "'Cormorant Garamond',serif",
                      fontSize: "1.2rem",
                      fontWeight: 700,
                      letterSpacing: ".06em",
                    }}
                  >
                    SOS
                  </span>
                </button>
              </div>
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontFamily: "'Cormorant Garamond',serif",
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    color: "var(--cn-deep)",
                  }}
                >
                  Emergency Ambulance Request
                </div>
                <div
                  style={{
                    fontSize: ".82rem",
                    color: "var(--cn-muted)",
                    marginTop: ".4rem",
                  }}
                >
                  Press SOS to alert emergency services
                </div>
              </div>
              <div className="cn-form-group" style={{ width: "100%" }}>
                <label htmlFor="sos-patient" className="cn-form-label">
                  Patient
                </label>
                <select
                  id="sos-patient"
                  className="cn-form-control"
                  value={sosPatient}
                  onChange={(e) => setSosPatient(e.target.value)}
                  data-ocid="emergency.patient.select"
                >
                  <option value="">General Emergency</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.room})
                    </option>
                  ))}
                </select>
              </div>
              <div className="cn-form-group" style={{ width: "100%" }}>
                <label htmlFor="sos-note" className="cn-form-label">
                  Note
                </label>
                <textarea
                  id="sos-note"
                  className="cn-form-control"
                  value={sosNote}
                  onChange={(e) => setSosNote(e.target.value)}
                  placeholder="Describe the emergency…"
                  style={{ minHeight: 70 }}
                  data-ocid="emergency.textarea"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="cn-card animate-fadeInRight">
          <div className="cn-card-header">
            <span className="cn-card-title">🚨 SOS Log</span>
          </div>
          <div style={{ maxHeight: 480, overflowY: "auto" }}>
            {log.length === 0 && (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem",
                  color: "var(--cn-muted)",
                  fontSize: ".9rem",
                }}
              >
                No SOS events recorded
              </div>
            )}
            {log.map((s, i) => (
              <div
                key={s.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                  padding: ".9rem 1.2rem",
                  borderBottom: "1px solid var(--cn-border)",
                  animation: `fadeInLeft .3s ease ${i * 0.05}s both`,
                }}
                data-ocid={`emergency.item.${i + 1}`}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: "rgba(201,79,79,.12)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1rem",
                    flexShrink: 0,
                    animation: "heartbeat 2s infinite",
                  }}
                >
                  🚨
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: ".88rem",
                      color: "var(--cn-deep)",
                    }}
                  >
                    {s.patientName}
                  </div>
                  <div style={{ fontSize: ".75rem", color: "var(--cn-muted)" }}>
                    {s.note}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: ".74rem",
                    color: "var(--cn-muted)",
                    textAlign: "right",
                  }}
                >
                  {s.time}
                  <br />
                  {fmtDateShort(s.date)}
                  <br />
                  <span
                    className="cn-badge cn-badge-red"
                    style={{ fontSize: ".65rem" }}
                  >
                    {s.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── NOTIFICATIONS ──
interface NotifPanelProps {
  open: boolean;
  onClose: () => void;
}

export function NotifPanel({ open, onClose }: NotifPanelProps) {
  const [tick, setTick] = useState(0);
  void tick;
  const notifs = load<Notification>(KEYS.notifs);

  if (!open) return null;

  function clearAll() {
    save(
      KEYS.notifs,
      load<Notification>(KEYS.notifs).map((x) => ({ ...x, unread: false })),
    );
    setTick((t) => t + 1);
    onClose();
  }

  return (
    <div
      className="cn-notif-panel"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={() => {}}
      role="presentation"
    >
      <div
        style={{
          padding: "1rem 1.2rem",
          borderBottom: "1px solid var(--cn-border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span
          style={{
            fontFamily: "'Cormorant Garamond',serif",
            fontSize: "1rem",
            fontWeight: 700,
            color: "var(--cn-deep)",
          }}
        >
          Notifications
        </span>
        <button
          className="cn-btn cn-btn-ghost cn-btn-sm"
          onClick={clearAll}
          data-ocid="notif.clear_button"
        >
          Clear all
        </button>
      </div>
      <div style={{ maxHeight: 400, overflowY: "auto" }}>
        {notifs.length === 0 && (
          <div
            style={{
              padding: "2rem",
              textAlign: "center",
              color: "var(--cn-muted)",
              fontSize: ".85rem",
            }}
          >
            No notifications
          </div>
        )}
        {notifs.slice(0, 12).map((n, i) => (
          <div
            key={n.id}
            style={{
              display: "flex",
              gap: ".8rem",
              alignItems: "flex-start",
              padding: ".85rem 1.2rem",
              borderBottom: "1px solid var(--cn-border)",
              cursor: "pointer",
              animation: `fadeInUp .3s ease ${i * 0.04}s both`,
            }}
            className="hover:bg-[var(--cn-warm)] transition-smooth"
            data-ocid={`notif.item.${i + 1}`}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: n.unread ? "#c94f4f" : "#4e9b82",
                flexShrink: 0,
                marginTop: ".25rem",
                animation: n.unread ? "pulse 2s infinite" : undefined,
              }}
            />
            <div>
              <div
                style={{
                  fontSize: ".82rem",
                  color: "var(--cn-text)",
                  lineHeight: 1.5,
                }}
              >
                {n.title}
              </div>
              <div
                style={{
                  fontSize: ".72rem",
                  color: "var(--cn-muted)",
                  marginTop: ".15rem",
                }}
              >
                {n.text} · {n.time}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
