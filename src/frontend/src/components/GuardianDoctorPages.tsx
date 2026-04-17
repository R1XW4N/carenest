import { useEffect, useState } from "react";
import {
  KEYS,
  type MedRecord,
  type Message,
  type Patient,
  type Schedule,
  type StaffNote,
  addNotif,
  fmtDate,
  fmtDateShort,
  getAllUsers,
  getCourseInfo,
  load,
  save,
  statusColor,
  timeNow,
  todayStr,
  uid,
} from "../types/data";
import { toast } from "./AdminPages";
import { CourseBar, PillBottle } from "./CourseVisuals";

interface GuardianPagesProps {
  guardianPatient: Patient | null;
  refreshKey: number;
}

// ── GUARDIAN OVERVIEW ──
export function GuardianOverview({
  guardianPatient,
  refreshKey,
}: GuardianPagesProps) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);
  void tick;

  const p = guardianPatient;
  if (!p)
    return (
      <div style={{ padding: "2rem", color: "var(--cn-muted)" }}>
        No patient linked to your account.
      </div>
    );

  const today = todayStr();
  const meds = load<MedRecord>(KEYS.medicine).filter(
    (m) => m.patientId === p.id && m.date === today,
  );
  const taken = meds.filter((m) => m.taken).length;
  const scheds = load<Schedule>(KEYS.schedules)
    .filter((s) => s.patientId === p.id && !s.done && s.date >= today)
    .slice(0, 1);
  const morningC = getCourseInfo(p, "morning");
  const notes = load<StaffNote>(KEYS.notes)
    .filter((n) => !n.patientId || n.patientId === p.id)
    .slice(-3)
    .reverse();

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Patient Overview</h1>
        <p className="cn-page-sub">Your loved one's care summary</p>
      </div>

      <div
        className="cn-patient-summary-card animate-scaleIn"
        style={{ marginBottom: "1.4rem" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <div
              style={{
                fontSize: ".72rem",
                opacity: 0.55,
                textTransform: "uppercase",
                letterSpacing: ".08em",
                marginBottom: ".3rem",
              }}
            >
              Patient Profile
            </div>
            <div
              style={{
                fontFamily: "'Cormorant Garamond',serif",
                fontSize: "1.6rem",
                fontWeight: 700,
                marginBottom: ".25rem",
              }}
            >
              {p.name}
            </div>
            <div style={{ fontSize: ".84rem", opacity: 0.65 }}>
              {p.room} · Age {p.age} · {p.ward}
            </div>
            {p.notes && (
              <div
                style={{ fontSize: ".78rem", opacity: 0.5, marginTop: ".3rem" }}
              >
                {p.notes}
              </div>
            )}
          </div>
          <span
            className={`cn-badge ${statusColor(p.status)}`}
            style={{ fontSize: ".82rem", padding: ".3rem 1rem" }}
          >
            {p.status}
          </span>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: "1rem",
            marginTop: "1.3rem",
          }}
        >
          {[
            { val: `${taken}/${meds.length}`, lbl: "Medicines Today" },
            {
              val: scheds.length ? fmtDateShort(scheds[0].date) : "—",
              lbl: "Next Visit",
            },
            { val: morningC.remaining, lbl: "Morning Pills Left" },
          ].map((v, i) => (
            <div
              key={i}
              style={{
                background: "rgba(255,255,255,.09)",
                borderRadius: 12,
                padding: ".9rem",
                border: "1px solid rgba(132,181,159,.18)",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: "'Cormorant Garamond',serif",
                  fontSize: "1.3rem",
                  fontWeight: 700,
                  color: "#84B59F",
                }}
              >
                {v.val}
              </div>
              <div
                style={{
                  fontSize: ".68rem",
                  color: "rgba(245,240,232,.5)",
                  marginTop: ".2rem",
                  textTransform: "uppercase",
                  letterSpacing: ".06em",
                }}
              >
                {v.lbl}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.4rem",
        }}
      >
        <div className="cn-card animate-fadeInLeft">
          <div className="cn-card-header">
            <span className="cn-card-title">Today's Medicine</span>
          </div>
          <div className="cn-card-body">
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
                <div
                  key={dose}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: ".9rem",
                    background: "#fff",
                    borderRadius: 14,
                    padding: ".85rem 1.1rem",
                    border: "1px solid var(--cn-border)",
                    boxShadow: "0 2px 10px rgba(26,58,48,.06)",
                    marginBottom: ".75rem",
                    transition: "all .2s",
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background: m?.taken
                        ? "rgba(132,181,159,.18)"
                        : "rgba(201,79,79,.1)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "1rem",
                      flexShrink: 0,
                    }}
                  >
                    {icons[dose]}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: ".9rem",
                        color: "var(--cn-deep)",
                      }}
                    >
                      {dose.charAt(0).toUpperCase() + dose.slice(1)}:{" "}
                      {medName || "(No medicine)"}
                    </div>
                    <div
                      style={{
                        fontSize: ".75rem",
                        color: "var(--cn-muted)",
                        marginTop: ".1rem",
                      }}
                    >
                      {dose.charAt(0).toUpperCase() + dose.slice(1)} dose
                    </div>
                  </div>
                  <span
                    className={`cn-badge ${m?.taken ? "cn-badge-green" : "cn-badge-red"}`}
                  >
                    {m?.taken ? "✓ Taken" : "✗ Pending"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="cn-card animate-fadeInRight">
          <div className="cn-card-header">
            <span className="cn-card-title">Recent Staff Notes</span>
          </div>
          <div
            className="cn-card-body"
            style={{ maxHeight: 250, overflowY: "auto" }}
          >
            {notes.length > 0 ? (
              notes.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: ".75rem",
                    background: "var(--cn-warm)",
                    borderRadius: 12,
                    marginBottom: ".6rem",
                    borderLeft: `3px solid ${n.priority === "urgent" ? "#c94f4f" : "#84B59F"}`,
                  }}
                >
                  <div
                    style={{
                      fontSize: ".86rem",
                      color: "var(--cn-text)",
                      lineHeight: 1.55,
                    }}
                  >
                    {n.text}
                  </div>
                  <div
                    style={{
                      fontSize: ".72rem",
                      color: "var(--cn-muted)",
                      marginTop: ".3rem",
                    }}
                  >
                    {n.author} · {n.time}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ fontSize: ".9rem", color: "var(--cn-muted)" }}>
                No notes today
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── GUARDIAN MEDICINE ──
export function GuardianMedicine({
  guardianPatient,
  refreshKey,
}: GuardianPagesProps) {
  const [date, setDate] = useState(todayStr());
  useEffect(() => {}, [refreshKey]);

  const p = guardianPatient;
  if (!p) return null;
  const meds = load<MedRecord>(KEYS.medicine).filter(
    (m) => m.patientId === p.id && m.date === date,
  );

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Medicine Status</h1>
        <p className="cn-page-sub">
          Track daily medicine and view course levels
        </p>
      </div>
      <div className="cn-card animate-fadeInUp">
        <div className="cn-card-header">
          <span className="cn-card-title">Medicine Course & Daily Status</span>
          <input
            type="date"
            className="cn-form-control"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ width: "auto" }}
          />
        </div>
        <div className="cn-card-body">
          {/* 3-dose course overview */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            {(["morning", "afternoon", "evening"] as const).map((dose) => {
              const icons = { morning: "🌅", afternoon: "☀️", evening: "🌙" };
              return (
                <div
                  key={dose}
                  style={{
                    padding: "1rem",
                    background: "rgba(70,130,180,.06)",
                    borderRadius: 12,
                    border: "1px solid rgba(70,130,180,.15)",
                  }}
                >
                  <div
                    style={{
                      fontSize: ".82rem",
                      fontWeight: 600,
                      color: "var(--cn-deep)",
                      marginBottom: ".6rem",
                    }}
                  >
                    {icons[dose]} {dose.charAt(0).toUpperCase() + dose.slice(1)}{" "}
                    Course
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: ".8rem",
                      alignItems: "center",
                    }}
                  >
                    <PillBottle p={p} dose={dose} />
                    <div style={{ flex: 1 }}>
                      <CourseBar p={p} dose={dose} showDetails />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Daily status */}
          {(["morning", "afternoon", "evening"] as const).map((dose) => {
            const icons = { morning: "🌅", afternoon: "☀️", evening: "🌙" };
            const foodLabels = {
              morning: "Breakfast",
              afternoon: "Lunch",
              evening: "Dinner",
            };
            const medName =
              dose === "morning"
                ? p.medMorning
                : dose === "afternoon"
                  ? p.medAfternoon
                  : p.medEvening;
            const m = meds.find((x) => x.dose === dose);
            return (
              <div
                key={dose}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: ".9rem",
                  background: "#fff",
                  borderRadius: 14,
                  padding: ".85rem 1.1rem",
                  border: "1px solid var(--cn-border)",
                  boxShadow: "0 2px 10px rgba(26,58,48,.06)",
                  marginBottom: ".75rem",
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: "rgba(132,181,159,.12)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.1rem",
                    flexShrink: 0,
                  }}
                >
                  {icons[dose]}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: ".9rem",
                      color: "var(--cn-deep)",
                    }}
                  >
                    {dose.charAt(0).toUpperCase() + dose.slice(1)} Medicine
                  </div>
                  <div
                    style={{
                      fontSize: ".75rem",
                      color: "var(--cn-muted)",
                      marginTop: ".1rem",
                    }}
                  >
                    {medName || "No medicine prescribed"}
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: ".25rem",
                    alignItems: "flex-end",
                  }}
                >
                  <span
                    className={`cn-badge ${m?.taken ? "cn-badge-green" : "cn-badge-red"}`}
                    style={{ fontSize: ".7rem" }}
                  >
                    💊 {m?.taken ? "Taken" : "Not Given"}
                  </span>
                  <span
                    className={`cn-badge ${m?.foodEaten ? "cn-badge-green" : "cn-badge-orange"}`}
                    style={{ fontSize: ".7rem" }}
                  >
                    🍽 {foodLabels[dose]}: {m?.foodEaten ? "Eaten" : "Pending"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── GUARDIAN SCHEDULE ──
export function GuardianSchedule({
  guardianPatient,
  refreshKey,
}: GuardianPagesProps) {
  useEffect(() => {}, [refreshKey]);
  const p = guardianPatient;
  if (!p) return null;
  const scheds = load<Schedule>(KEYS.schedules)
    .filter((s) => s.patientId === p.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Doctor Visits</h1>
        <p className="cn-page-sub">Upcoming and past medical consultations</p>
      </div>
      <div className="cn-card animate-fadeInUp">
        <div className="cn-card-header">
          <span className="cn-card-title">Consultation Schedule</span>
        </div>
        <div className="cn-card-body">
          {scheds.length === 0 && (
            <div
              style={{
                fontSize: ".9rem",
                color: "var(--cn-muted)",
                padding: "1rem 0",
              }}
            >
              No visits scheduled
            </div>
          )}
          {scheds.map((s, i) => {
            const d = new Date(`${s.date}T00:00:00`);
            return (
              <div
                key={s.id}
                className="cn-schedule-item"
                style={{
                  animation: `fadeInLeft .35s ease ${i * 0.06}s both`,
                  marginBottom: ".85rem",
                }}
                data-ocid={`g-schedule.item.${i + 1}`}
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
                    {s.doctor}
                  </div>
                  <div
                    style={{
                      fontSize: ".78rem",
                      color: "var(--cn-muted)",
                      marginTop: ".2rem",
                    }}
                  >
                    {s.type} · {s.time}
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
                    {s.done ? "✓ Completed" : "📅 Upcoming"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── GUARDIAN CHAT ──
interface GuardianChatProps {
  guardianPatient: Patient | null;
  refreshKey: number;
}

export function GuardianChat({
  guardianPatient,
  refreshKey,
}: GuardianChatProps) {
  const [msgText, setMsgText] = useState("");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);
  void tick;

  const p = guardianPatient;
  if (!p) return null;
  const patientRef = p;
  const msgs = load<Message>(KEYS.messages).filter(
    (m) => m.patientId === patientRef.id,
  );

  function sendMsg() {
    if (!msgText.trim()) return;
    const allMsgs = load<Message>(KEYS.messages);
    allMsgs.push({
      id: uid(),
      patientId: patientRef.id,
      from: "guardian",
      text: msgText.trim(),
      time: timeNow(),
      date: todayStr(),
    });
    save(KEYS.messages, allMsgs);
    setMsgText("");
    setTick((t) => t + 1);
    // Auto-reply
    const replies = [
      `Thank you for reaching out! ${patientRef.name} is being well cared for.`,
      `Good day! We've noted your message and will get back to you shortly.`,
      `${patientRef.name} is comfortable. The nursing staff is attending to their needs. 🌿`,
      `We've received your message. You'll hear from us within the hour.`,
    ];
    setTimeout(() => {
      const ms = load<Message>(KEYS.messages);
      ms.push({
        id: uid(),
        patientId: patientRef.id,
        from: "admin",
        text: replies[Math.floor(Math.random() * replies.length)],
        time: timeNow(),
        date: todayStr(),
      });
      save(KEYS.messages, ms);
      addNotif("💬 Staff reply", "You have a new message from CareNest staff.");
      setTick((t) => t + 1);
    }, 1600);
  }

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Chat with Staff</h1>
      </div>
      <div
        className="cn-card animate-fadeInUp"
        style={{
          height: "calc(100vh - 200px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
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
          <div className="cn-chat-thread-avatar" style={{ fontSize: ".8rem" }}>
            CN
          </div>
          <div>
            <div
              style={{
                fontSize: ".92rem",
                fontWeight: 700,
                color: "var(--cn-deep)",
              }}
            >
              CareNest Staff
            </div>
            <div style={{ fontSize: ".74rem", color: "var(--cn-muted)" }}>
              {p.name} – Patient Care Team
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
          {msgs.map((m) => (
            <div
              key={m.id}
              className={`cn-msg-row ${m.from === "guardian" ? "from-me" : "from-them"}`}
            >
              <div className="cn-msg-bubble">{m.text}</div>
              <div
                style={{
                  fontSize: ".67rem",
                  color: "var(--cn-muted)",
                  marginTop: ".25rem",
                }}
              >
                {m.from === "guardian" ? "You" : "CareNest Staff"} · {m.time}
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
            placeholder="Type your message…"
            rows={1}
            style={{
              flex: 1,
              background: "var(--cn-warm)",
              border: "1.5px solid var(--cn-border)",
              borderRadius: 12,
              padding: ".65rem 1rem",
              fontSize: ".86rem",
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
            data-ocid="g-chat.textarea"
          />
          <button
            className="cn-btn cn-btn-primary cn-btn-sm"
            onClick={sendMsg}
            data-ocid="g-chat.submit_button"
          >
            Send ➤
          </button>
        </div>
      </div>
    </div>
  );
}

// ── DOCTOR DASHBOARD ──
interface DoctorPagesProps {
  doctorName: string;
  doctorUsername: string;
  refreshKey: number;
  navigate: (p: string) => void;
}

export function DocDashboard({
  doctorName,
  doctorUsername,
  refreshKey,
  navigate,
}: DoctorPagesProps) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);
  void tick;

  const { getAllUsers: _unused } = { getAllUsers };
  void _unused;
  const cred = getAllUsers()[doctorUsername];
  const allPatients = load<Patient>(KEYS.patients);
  const myPatients = allPatients.filter((p) => p.doctor === doctorName);
  const today = todayStr();
  const scheds = load<Schedule>(KEYS.schedules);
  const todayScheds = scheds.filter(
    (s) =>
      s.date === today &&
      !s.done &&
      myPatients.some((p) => p.id === s.patientId),
  );
  const prescriptions = load<{ patientId: string }>(KEYS.prescriptions).filter(
    (rx) => myPatients.some((p) => p.id === rx.patientId),
  );
  const criticals = myPatients.filter((p) => p.status === "Critical");

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Doctor Dashboard</h1>
        <p className="cn-page-sub">
          {cred?.name ?? doctorName} · {cred?.specialty ?? ""}
        </p>
      </div>
      <div
        className="cn-doctor-hero animate-scaleIn"
        style={{ marginBottom: "1.4rem" }}
      >
        <div
          style={{
            fontFamily: "'Cormorant Garamond',serif",
            fontSize: "1.6rem",
            fontWeight: 700,
            marginBottom: ".2rem",
          }}
        >
          Welcome, {cred?.name ?? doctorName}
        </div>
        <div style={{ fontSize: ".82rem", opacity: 0.65 }}>
          {cred?.specialty ?? "Medical Professional"} · CareNest Hospital
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4,1fr)",
            gap: "1rem",
            marginTop: "1.2rem",
          }}
        >
          {[
            { val: myPatients.length, lbl: "My Patients" },
            { val: todayScheds.length, lbl: "Today's Visits" },
            { val: criticals.length, lbl: "Critical" },
            { val: prescriptions.length, lbl: "Prescriptions" },
          ].map((s, i) => (
            <div
              key={i}
              style={{
                background: "rgba(255,255,255,.1)",
                borderRadius: 12,
                padding: ".9rem",
                border: "1px solid rgba(255,255,255,.15)",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: "'Cormorant Garamond',serif",
                  fontSize: "1.3rem",
                  fontWeight: 700,
                  color: "#7aaddd",
                }}
              >
                {s.val}
              </div>
              <div
                style={{
                  fontSize: ".68rem",
                  opacity: 0.6,
                  marginTop: ".2rem",
                  textTransform: "uppercase",
                  letterSpacing: ".05em",
                }}
              >
                {s.lbl}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.4rem",
          marginBottom: "1.4rem",
        }}
      >
        <div className="cn-card animate-fadeInLeft">
          <div className="cn-card-header">
            <span className="cn-card-title">Today's Appointments</span>
            <button
              className="cn-btn cn-btn-doctor cn-btn-sm"
              onClick={() => navigate("doc-schedule")}
              data-ocid="doc-dashboard.schedule_link"
            >
              View All
            </button>
          </div>
          <div className="cn-card-body" style={{ padding: ".8rem" }}>
            {todayScheds.length > 0 ? (
              todayScheds.map((s, i) => {
                const p = myPatients.find((x) => x.id === s.patientId);
                return (
                  <div
                    key={s.id}
                    className="cn-schedule-item"
                    style={{
                      marginBottom: ".6rem",
                      animation: `fadeInLeft .3s ease ${i * 0.06}s both`,
                      padding: ".8rem 1rem",
                    }}
                  >
                    <div
                      className="cn-date-block"
                      style={{
                        minWidth: 44,
                        background: "rgba(70,130,180,.8)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: ".65rem",
                          textTransform: "uppercase",
                        }}
                      >
                        Today
                      </div>
                      <div
                        style={{
                          fontFamily: "'Cormorant Garamond',serif",
                          fontSize: "1.1rem",
                          fontWeight: 700,
                        }}
                      >
                        {s.time}
                      </div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: ".9rem",
                          color: "var(--cn-deep)",
                        }}
                      >
                        {p?.name ?? "Unknown"}
                      </div>
                      <div
                        style={{ fontSize: ".78rem", color: "var(--cn-muted)" }}
                      >
                        {s.type} · {p?.room}
                      </div>
                    </div>
                    <button
                      className="cn-btn cn-btn-doctor cn-btn-sm"
                      onClick={() => {
                        const s2 = load<Schedule>(KEYS.schedules);
                        const idx = s2.findIndex((x) => x.id === s.id);
                        if (idx > -1) {
                          s2[idx].done = true;
                          save(KEYS.schedules, s2);
                          setTick((t) => t + 1);
                          toast("Visit marked complete");
                        }
                      }}
                    >
                      ✓ Done
                    </button>
                  </div>
                );
              })
            ) : (
              <div style={{ fontSize: ".9rem", color: "var(--cn-muted)" }}>
                No appointments today ✅
              </div>
            )}
          </div>
        </div>
        <div className="cn-card animate-fadeInRight">
          <div className="cn-card-header">
            <span className="cn-card-title">Critical Patients</span>
          </div>
          <div className="cn-card-body">
            {criticals.length > 0 ? (
              criticals.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: ".9rem",
                    background: "#fff",
                    borderRadius: 14,
                    padding: ".85rem 1.1rem",
                    border: "1px solid var(--cn-border)",
                    boxShadow: "0 2px 10px rgba(26,58,48,.06)",
                    marginBottom: ".75rem",
                    cursor: "pointer",
                  }}
                  onClick={() => navigate("doc-patients")}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background: "rgba(201,79,79,.12)",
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
                        fontSize: ".9rem",
                        color: "var(--cn-deep)",
                      }}
                    >
                      {p.name}
                    </div>
                    <div
                      style={{ fontSize: ".75rem", color: "var(--cn-muted)" }}
                    >
                      {p.room} · Age {p.age}
                    </div>
                  </div>
                  <span className="cn-badge cn-badge-red">Critical</span>
                </div>
              ))
            ) : (
              <div style={{ fontSize: ".9rem", color: "var(--cn-muted)" }}>
                No critical patients ✅
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── DOCTOR PATIENTS ──
export function DocPatients({
  doctorName,
  refreshKey,
}: { doctorName: string; refreshKey: number }) {
  useEffect(() => {}, [refreshKey]);
  const allPatients2 = load<Patient>(KEYS.patients);
  const myPatients = allPatients2.filter((p) => p.doctor === doctorName);
  const today = todayStr();
  const meds = load<MedRecord>(KEYS.medicine).filter((m) => m.date === today);

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">My Patients</h1>
        <p className="cn-page-sub">
          {myPatients.length} patients under {doctorName}
        </p>
      </div>
      {myPatients.length === 0 && (
        <div style={{ padding: "2rem", color: "var(--cn-muted)" }}>
          No patients assigned to you.
        </div>
      )}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: "1.2rem",
        }}
      >
        {myPatients.map((p, i) => {
          const pm = meds.filter((m) => m.patientId === p.id);
          const taken = pm.filter((m) => m.taken).length;
          const mc = getCourseInfo(p, "morning");
          return (
            <div
              key={p.id}
              className="cn-card animate-fadeInUp"
              style={{
                padding: "1.1rem",
                cursor: "pointer",
                animationDelay: `${i * 0.07}s`,
                borderRadius: 14,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: ".8rem",
                  marginBottom: ".8rem",
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: "rgba(132,181,159,.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.2rem",
                  }}
                >
                  {p.gender === "Female" ? "👵" : "👴"}
                </div>
                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: ".92rem",
                      color: "var(--cn-deep)",
                    }}
                  >
                    {p.name}
                  </div>
                  <div style={{ fontSize: ".74rem", color: "var(--cn-muted)" }}>
                    {p.room} · Age {p.age}
                  </div>
                </div>
                <span
                  className={`cn-badge ${({ Stable: "cn-badge-green", Monitor: "cn-badge-orange", Critical: "cn-badge-red" } as Record<string, string>)[p.status] ?? "cn-badge-blue"}`}
                  style={{ marginLeft: "auto" }}
                >
                  {p.status}
                </span>
              </div>
              <div style={{ marginBottom: ".6rem" }}>
                <div
                  style={{
                    fontSize: ".72rem",
                    color: "var(--cn-muted)",
                    marginBottom: ".2rem",
                  }}
                >
                  Morning Course
                </div>
                <div className="cn-course-bar-track">
                  <div
                    className={`cn-course-bar-fill cn-bar-${mc.level}`}
                    style={{ width: `${mc.pct}%` }}
                  />
                </div>
              </div>
              <div
                style={{
                  background: "var(--cn-warm)",
                  borderRadius: 10,
                  padding: ".7rem .85rem",
                  fontSize: ".78rem",
                }}
              >
                <div
                  style={{
                    fontSize: ".72rem",
                    fontWeight: 700,
                    color: "var(--cn-muted)",
                    textTransform: "uppercase",
                    letterSpacing: ".06em",
                    marginBottom: ".3rem",
                  }}
                >
                  Today's Medicines
                </div>
                {(["morning", "afternoon", "evening"] as const).map((dose) => {
                  const icons = {
                    morning: "🌅",
                    afternoon: "☀️",
                    evening: "🌙",
                  };
                  const m = pm.find((x) => x.dose === dose);
                  return (
                    <div
                      key={dose}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: ".25rem 0",
                        borderBottom: "1px solid var(--cn-border)",
                      }}
                    >
                      <span>
                        {icons[dose]}{" "}
                        {dose.charAt(0).toUpperCase() + dose.slice(1)}
                      </span>
                      <span
                        className={`cn-badge ${m?.taken ? "cn-badge-green" : "cn-badge-red"}`}
                        style={{ fontSize: ".65rem" }}
                      >
                        {m?.taken ? "✓" : "✗"}
                      </span>
                    </div>
                  );
                })}
                <div
                  style={{
                    marginTop: ".4rem",
                    fontSize: ".74rem",
                    color: "var(--cn-muted)",
                  }}
                >
                  {taken}/{pm.length} doses · {mc.remaining} morning pills
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── DOCTOR PRESCRIPTIONS ──
interface PrescriptionModalProps {
  open: boolean;
  prePatientId: string | null;
  doctorName: string;
  patients: Patient[];
  onClose: () => void;
  onSaved: () => void;
}

function PrescriptionModal({
  open,
  prePatientId,
  doctorName,
  patients,
  onClose,
  onSaved,
}: PrescriptionModalProps) {
  const [patientId, setPatientId] = useState("");
  const [drugs, setDrugs] = useState([
    { name: "", dose: "", timing: "", frequency: "Once daily" },
  ]);
  const [totalPills, setTotalPills] = useState("");
  const [dosesPerDay, setDosesPerDay] = useState("3");
  const [refillAt, setRefillAt] = useState("10");
  const [rxNotes, setRxNotes] = useState("");

  useEffect(() => {
    if (prePatientId) setPatientId(prePatientId);
    setDrugs([{ name: "", dose: "", timing: "", frequency: "Once daily" }]);
  }, [open, prePatientId]);

  function addDrug() {
    setDrugs((d) => [
      ...d,
      { name: "", dose: "", timing: "", frequency: "Once daily" },
    ]);
  }
  function removeDrug(i: number) {
    setDrugs((d) => d.filter((_, j) => j !== i));
  }
  function updateDrug(i: number, k: string, v: string) {
    setDrugs((d) => d.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  }

  function save_() {
    if (!patientId) {
      toast("Please select patient", "error");
      return;
    }
    const validDrugs = drugs.filter((d) => d.name.trim());
    if (!validDrugs.length) {
      toast("Add at least one medicine", "error");
      return;
    }
    const rxList = load<Record<string, unknown>>(KEYS.prescriptions);
    const entry = {
      id: uid(),
      patientId,
      doctor: doctorName,
      date: todayStr(),
      drugs: validDrugs,
      totalPills: Number.parseInt(totalPills) || 0,
      dosesPerDay: Number.parseInt(dosesPerDay) || 3,
      refillAt: Number.parseInt(refillAt) || 10,
      notes: rxNotes,
    };
    rxList.push(entry);
    save(KEYS.prescriptions, rxList);
    const allPatients = load<Patient>(KEYS.patients);
    const idx = allPatients.findIndex((x) => x.id === patientId);
    if (idx > -1 && entry.totalPills > 0) {
      allPatients[idx].medMorningTotal =
        (allPatients[idx].medMorningTotal ?? 0) + entry.totalPills;
      allPatients[idx].dosesPerDay = entry.dosesPerDay;
      save(KEYS.patients, allPatients);
    }
    const p = patients.find((x) => x.id === patientId);
    addNotif("💊 New prescription", `${doctorName} prescribed for ${p?.name}`);
    toast("Prescription saved successfully");
    onSaved();
    onClose();
  }

  return (
    <Modal
      id="prescription-modal"
      title="New Prescription"
      open={open}
      onClose={onClose}
      maxWidth={580}
      footer={
        <>
          <button className="cn-btn cn-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="cn-btn cn-btn-doctor"
            onClick={save_}
            data-ocid="prescription.submit_button"
          >
            💊 Save Prescription
          </button>
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div className="cn-form-group">
          <label htmlFor="rx-patient" className="cn-form-label">
            Patient *
          </label>
          <select
            id="rx-patient"
            className="cn-form-control"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
          >
            <option value="">Select patient…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.room})
              </option>
            ))}
          </select>
        </div>
        {drugs.map((d, i) => (
          <div
            key={i}
            style={{
              background: "var(--cn-warm)",
              borderRadius: 12,
              padding: ".9rem 1rem",
              border: "1px solid var(--cn-border)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: ".6rem",
              }}
            >
              <span
                style={{
                  fontSize: ".78rem",
                  fontWeight: 700,
                  color: "var(--cn-muted)",
                }}
              >
                MEDICINE {i + 1}
              </span>
              {i > 0 && (
                <button
                  className="cn-btn cn-btn-ghost cn-btn-sm"
                  style={{ padding: ".2rem .5rem", fontSize: ".7rem" }}
                  onClick={() => removeDrug(i)}
                >
                  ✕
                </button>
              )}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: ".7rem",
              }}
            >
              {[
                { k: "name", lbl: "Drug Name", ph: "Metformin 500mg" },
                { k: "dose", lbl: "Dose", ph: "1 tablet" },
                { k: "timing", lbl: "Timing", ph: "Morning with food" },
              ].map(({ k, lbl, ph }) => (
                <div key={k} className="cn-form-group">
                  <label
                    htmlFor={`drug-${k}-${i}`}
                    className="cn-form-label"
                    style={{ fontSize: ".7rem" }}
                  >
                    {lbl}
                  </label>
                  <input
                    id={`drug-${k}-${i}`}
                    className="cn-form-control"
                    value={d[k as keyof typeof d]}
                    onChange={(e) => updateDrug(i, k, e.target.value)}
                    placeholder={ph}
                  />
                </div>
              ))}
              <div className="cn-form-group">
                <label
                  htmlFor={`drug-freq-${i}`}
                  className="cn-form-label"
                  style={{ fontSize: ".7rem" }}
                >
                  Frequency
                </label>
                <select
                  id={`drug-freq-${i}`}
                  className="cn-form-control"
                  value={d.frequency}
                  onChange={(e) => updateDrug(i, "frequency", e.target.value)}
                >
                  <option>Once daily</option>
                  <option>Twice daily</option>
                  <option>Thrice daily</option>
                  <option>As needed</option>
                  <option>Weekly</option>
                </select>
              </div>
            </div>
          </div>
        ))}
        <button
          className="cn-btn cn-btn-outline cn-btn-sm"
          onClick={addDrug}
          style={{ alignSelf: "flex-start" }}
        >
          + Add Another Medicine
        </button>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: "1rem",
          }}
        >
          <div className="cn-form-group">
            <label htmlFor="rx-total-pills" className="cn-form-label">
              Total Pills in Course
            </label>
            <input
              id="rx-total-pills"
              className="cn-form-control"
              type="number"
              value={totalPills}
              onChange={(e) => setTotalPills(e.target.value)}
              placeholder="90"
            />
          </div>
          <div className="cn-form-group">
            <label htmlFor="rx-doses-per-day" className="cn-form-label">
              Doses Per Day
            </label>
            <select
              id="rx-doses-per-day"
              className="cn-form-control"
              value={dosesPerDay}
              onChange={(e) => setDosesPerDay(e.target.value)}
            >
              <option value="1">1/day</option>
              <option value="2">2/day</option>
              <option value="3">3/day</option>
            </select>
          </div>
          <div className="cn-form-group">
            <label htmlFor="rx-refill-at" className="cn-form-label">
              Refill Threshold
            </label>
            <input
              id="rx-refill-at"
              className="cn-form-control"
              type="number"
              value={refillAt}
              onChange={(e) => setRefillAt(e.target.value)}
              placeholder="10"
            />
          </div>
        </div>
        <div className="cn-form-group">
          <label htmlFor="rx-notes-field" className="cn-form-label">
            Clinical Notes
          </label>
          <textarea
            id="rx-notes-field"
            className="cn-form-control"
            value={rxNotes}
            onChange={(e) => setRxNotes(e.target.value)}
            placeholder="Dietary restrictions, side effects…"
            style={{ minHeight: 70 }}
          />
        </div>
      </div>
    </Modal>
  );
}

// re-import Modal (already defined in AdminPages, but we need it here too)
import { Modal } from "./AdminPages";

interface Prescription2 {
  id: string;
  patientId: string;
  doctor: string;
  date: string;
  drugs: { name: string; dose: string; timing: string; frequency: string }[];
  totalPills: number;
  notes: string;
}

export function DocPrescriptions({
  doctorName,
  refreshKey,
}: { doctorName: string; refreshKey: number }) {
  const [rxOpen, setRxOpen] = useState(false);
  const [prePatientId, setPrePatientId] = useState<string | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    null,
  );
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);
  void tick;

  const allPatients = load<Patient>(KEYS.patients);
  const myPatients = allPatients.filter((p) => p.doctor === doctorName);
  const prescriptions = load<Prescription2>(KEYS.prescriptions).filter((rx) =>
    myPatients.some((p) => p.id === rx.patientId),
  );

  const selectedRx = selectedPatientId
    ? prescriptions.filter((rx) => rx.patientId === selectedPatientId)
    : [];
  const selectedP = selectedPatientId
    ? myPatients.find((p) => p.id === selectedPatientId)
    : null;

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
          <h1 className="cn-page-title">Prescriptions</h1>
          <p className="cn-page-sub">
            Manage medicine prescriptions for your patients
          </p>
        </div>
        <button
          className="cn-btn cn-btn-doctor"
          onClick={() => {
            setPrePatientId(null);
            setRxOpen(true);
          }}
          data-ocid="prescriptions.open_modal_button"
        >
          + New Prescription
        </button>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1.4fr",
          gap: "1.4rem",
        }}
      >
        <div className="animate-fadeInLeft">
          <div
            style={{
              fontFamily: "'Cormorant Garamond',serif",
              fontSize: "1.05rem",
              fontWeight: 700,
              color: "var(--cn-deep)",
              marginBottom: ".8rem",
            }}
          >
            My Patients
          </div>
          {myPatients.map((p) => (
            <div
              key={p.id}
              className="cn-card"
              style={{
                padding: "1.1rem",
                marginBottom: ".7rem",
                cursor: "pointer",
                borderRadius: 14,
              }}
              onClick={() => setSelectedPatientId(p.id)}
              data-ocid={`prescriptions.patient.${myPatients.indexOf(p) + 1}`}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: ".8rem" }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: "rgba(132,181,159,.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.2rem",
                  }}
                >
                  {p.gender === "Female" ? "👵" : "👴"}
                </div>
                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: ".92rem",
                      color: "var(--cn-deep)",
                    }}
                  >
                    {p.name}
                  </div>
                  <div style={{ fontSize: ".74rem", color: "var(--cn-muted)" }}>
                    {p.room}
                  </div>
                </div>
                <span
                  className="cn-badge cn-badge-blue"
                  style={{ marginLeft: "auto", fontSize: ".65rem" }}
                >
                  {prescriptions.filter((rx) => rx.patientId === p.id).length}{" "}
                  Rx
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="animate-fadeInRight">
          {!selectedP ? (
            <div
              style={{
                color: "var(--cn-muted)",
                fontSize: ".9rem",
                textAlign: "center",
                padding: "2rem",
              }}
            >
              ← Select a patient to view prescriptions
            </div>
          ) : (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: ".8rem",
                }}
              >
                <div
                  style={{
                    fontFamily: "'Cormorant Garamond',serif",
                    fontSize: "1rem",
                    fontWeight: 700,
                    color: "var(--cn-deep)",
                  }}
                >
                  Prescriptions for {selectedP.name}
                </div>
                <button
                  className="cn-btn cn-btn-doctor cn-btn-sm"
                  onClick={() => {
                    setPrePatientId(selectedPatientId);
                    setRxOpen(true);
                  }}
                >
                  + Add
                </button>
              </div>
              {selectedRx.length === 0 && (
                <div
                  style={{
                    fontSize: ".9rem",
                    color: "var(--cn-muted)",
                    padding: "1rem 0",
                  }}
                >
                  No prescriptions yet.
                </div>
              )}
              {[...selectedRx].reverse().map((rx, i) => (
                <div
                  key={rx.id}
                  className="cn-prescription-card"
                  style={{ animationDelay: `${i * 0.06}s` }}
                  data-ocid={`prescriptions.item.${i + 1}`}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: ".6rem",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        color: "var(--cn-deep)",
                        fontSize: ".92rem",
                      }}
                    >
                      {fmtDate(rx.date)}
                    </span>
                  </div>
                  {rx.drugs.map((d, j) => (
                    <div
                      key={j}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: ".5rem",
                        padding: ".4rem 0",
                        borderBottom: "1px solid var(--cn-border)",
                        fontSize: ".82rem",
                      }}
                    >
                      <span>💊</span>
                      <div>
                        <div
                          style={{ fontWeight: 600, color: "var(--cn-text)" }}
                        >
                          {d.name}
                        </div>
                        <div
                          style={{
                            color: "var(--cn-muted)",
                            fontSize: ".74rem",
                            marginTop: ".1rem",
                          }}
                        >
                          {d.dose} · {d.timing} · {d.frequency}
                        </div>
                      </div>
                    </div>
                  ))}
                  {rx.notes && (
                    <div
                      style={{
                        marginTop: ".6rem",
                        padding: ".5rem .7rem",
                        background: "var(--cn-warm)",
                        borderRadius: 8,
                        fontSize: ".76rem",
                        color: "var(--cn-muted)",
                      }}
                    >
                      📝 {rx.notes}
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      <PrescriptionModal
        open={rxOpen}
        prePatientId={prePatientId}
        doctorName={doctorName}
        patients={myPatients}
        onClose={() => setRxOpen(false)}
        onSaved={() => setTick((t) => t + 1)}
      />
    </div>
  );
}

// ── DOCTOR SCHEDULE ──
export function DocSchedule({
  doctorName,
  refreshKey,
}: { doctorName: string; refreshKey: number }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);
  void tick;

  const allPatients = load<Patient>(KEYS.patients);
  const myPatients = allPatients.filter((p) => p.doctor === doctorName);
  const today = todayStr();
  const allScheds = load<Schedule>(KEYS.schedules).filter((s) =>
    myPatients.some((p) => p.id === s.patientId),
  );
  const upcoming = allScheds
    .filter((s) => !s.done && s.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const past = allScheds
    .filter((s) => s.done || s.date < today)
    .sort((a, b) => b.date.localeCompare(a.date));

  function markDone(id: string) {
    const s = load<Schedule>(KEYS.schedules);
    const idx = s.findIndex((x) => x.id === id);
    if (idx > -1) {
      s[idx].done = true;
      save(KEYS.schedules, s);
      setTick((t) => t + 1);
      toast("Visit marked complete");
    }
  }

  const renderList = (list: Schedule[]) =>
    list.map((s, i) => {
      const p = myPatients.find((x) => x.id === s.patientId);
      const d = new Date(`${s.date}T00:00:00`);
      return (
        <div
          key={s.id}
          className="cn-schedule-item"
          style={{
            animation: `fadeInLeft .35s ease ${i * 0.05}s both`,
            marginBottom: ".85rem",
          }}
        >
          <div className="cn-date-block">
            <div
              style={{
                fontSize: ".65rem",
                textTransform: "uppercase",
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
              {s.type} · {s.time} · {p?.room ?? "—"}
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
              {s.done ? "✓ Done" : "📅 Upcoming"}
            </span>
          </div>
          {!s.done && (
            <button
              className="cn-btn cn-btn-doctor cn-btn-sm"
              onClick={() => markDone(s.id)}
            >
              ✓ Done
            </button>
          )}
        </div>
      );
    });

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">My Schedule</h1>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.4rem",
        }}
      >
        <div className="cn-card animate-fadeInLeft">
          <div className="cn-card-header">
            <span className="cn-card-title">📅 Upcoming</span>
          </div>
          <div className="cn-card-body" style={{ padding: ".8rem" }}>
            {upcoming.length > 0 ? (
              renderList(upcoming)
            ) : (
              <div style={{ fontSize: ".9rem", color: "var(--cn-muted)" }}>
                No visits
              </div>
            )}
          </div>
        </div>
        <div className="cn-card animate-fadeInRight">
          <div className="cn-card-header">
            <span className="cn-card-title">✅ Completed</span>
          </div>
          <div className="cn-card-body" style={{ padding: ".8rem" }}>
            {past.length > 0 ? (
              renderList(past)
            ) : (
              <div style={{ fontSize: ".9rem", color: "var(--cn-muted)" }}>
                No visits
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── DOCTOR NOTES ──
export function DocNotes({
  doctorName,
  refreshKey,
}: { doctorName: string; refreshKey: number }) {
  const [tick, setTick] = useState(0);
  const [notePatient, setNotePatient] = useState("");
  const [notePriority, setNotePriority] = useState("normal");
  const [noteText, setNoteText] = useState("");
  useEffect(() => {
    setTick((t) => t + 1);
  }, [refreshKey]);
  void tick;

  const allPatients = load<Patient>(KEYS.patients);
  const myPatients = allPatients.filter((p) => p.doctor === doctorName);
  const notes = load<StaffNote>(KEYS.notes).filter(
    (n) =>
      n.author === doctorName ||
      (n.patientId && myPatients.some((p) => p.id === n.patientId)),
  );

  function addNote() {
    if (!noteText.trim()) {
      toast("Please write a note", "error");
      return;
    }
    const n = load<StaffNote>(KEYS.notes);
    n.push({
      id: uid(),
      patientId: notePatient,
      author: doctorName,
      priority: notePriority as StaffNote["priority"],
      text: noteText.trim(),
      time: timeNow(),
      date: todayStr(),
    });
    save(KEYS.notes, n);
    setNoteText("");
    setTick((t) => t + 1);
    toast("Clinical note posted");
  }

  return (
    <div>
      <div style={{ marginBottom: "1.8rem" }} className="animate-fadeInDown">
        <h1 className="cn-page-title">Clinical Notes</h1>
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
            <span className="cn-card-title">Add Clinical Note</span>
          </div>
          <div
            className="cn-card-body"
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            <div className="cn-form-group">
              <label htmlFor="doc-note-patient" className="cn-form-label">
                Patient
              </label>
              <select
                id="doc-note-patient"
                className="cn-form-control"
                value={notePatient}
                onChange={(e) => setNotePatient(e.target.value)}
              >
                <option value="">Select patient…</option>
                {myPatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="cn-form-group">
              <label htmlFor="doc-note-priority" className="cn-form-label">
                Priority
              </label>
              <select
                id="doc-note-priority"
                className="cn-form-control"
                value={notePriority}
                onChange={(e) => setNotePriority(e.target.value)}
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="cn-form-group">
              <label htmlFor="doc-note-text" className="cn-form-label">
                Note
              </label>
              <textarea
                id="doc-note-text"
                className="cn-form-control"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Clinical observations…"
                style={{ minHeight: 120 }}
                data-ocid="doc-notes.textarea"
              />
            </div>
            <button
              className="cn-btn cn-btn-doctor"
              onClick={addNote}
              data-ocid="doc-notes.submit_button"
            >
              📝 Post Clinical Note
            </button>
          </div>
        </div>
        <div className="cn-card animate-fadeInRight">
          <div className="cn-card-header">
            <span className="cn-card-title">My Notes</span>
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
                No clinical notes yet
              </div>
            )}
            {[...notes].reverse().map((n, i) => {
              const p = allPatients.find((x) => x.id === n.patientId);
              return (
                <div
                  key={n.id}
                  style={{
                    background:
                      n.priority === "urgent"
                        ? "rgba(201,79,79,.06)"
                        : n.priority === "high"
                          ? "rgba(193,125,74,.06)"
                          : "rgba(70,130,180,.05)",
                    borderRadius: 12,
                    padding: "1rem",
                    marginBottom: ".7rem",
                    borderLeft: `3px solid ${n.priority === "urgent" ? "#c94f4f" : n.priority === "high" ? "#c17d4a" : "#4682b4"}`,
                    animation: `fadeInUp .35s ease ${i * 0.05}s both`,
                  }}
                  data-ocid={`doc-notes.item.${i + 1}`}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: ".5rem",
                      marginBottom: ".4rem",
                    }}
                  >
                    <span
                      className={`cn-badge ${({ urgent: "cn-badge-red", high: "cn-badge-orange", normal: "cn-badge-green" } as Record<string, string>)[n.priority] ?? "cn-badge-blue"}`}
                      style={{ fontSize: ".65rem" }}
                    >
                      {n.priority.toUpperCase()}
                    </span>
                    {p && <span className="cn-tag">{p.name}</span>}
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
