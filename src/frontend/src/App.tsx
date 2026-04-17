import { useCallback, useEffect, useRef, useState } from "react";
import {
  Dashboard,
  EmergencyPage,
  MedicineTracker,
  MessagesPage,
  NotifPanel,
  PatientModal,
  PatientsPage,
  RefillModal,
  SchedulePage,
  StaffNotesPage,
  ToastContainer,
  ViewPatientModal,
  toast,
} from "./components/AdminPages";
import {
  DocDashboard,
  DocNotes,
  DocPatients,
  DocPrescriptions,
  DocSchedule,
  GuardianChat,
  GuardianMedicine,
  GuardianOverview,
  GuardianSchedule,
} from "./components/GuardianDoctorPages";
import { LoginPage } from "./components/LoginPage";
import {
  KEYS,
  type Notification,
  type Patient,
  type Role,
  type UserRecord,
  addNotif,
  getAllUsers,
  load,
  save,
  seedData,
} from "./types/data";

type Page =
  | "dashboard"
  | "patients"
  | "medicine"
  | "schedule"
  | "messages"
  | "staff-notes"
  | "emergency"
  | "g-overview"
  | "g-medicine"
  | "g-schedule"
  | "g-chat"
  | "doc-dashboard"
  | "doc-patients"
  | "doc-prescriptions"
  | "doc-schedule"
  | "doc-notes";

interface AppState {
  loggedIn: boolean;
  currentUser: string;
  currentRole: Role;
  currentCred: UserRecord | null;
  guardianPatient: Patient | null;
}

const NOTIF_FIRED_KEY = () =>
  `cn_notif_fired_${new Date().toISOString().slice(0, 10)}`;

export default function App() {
  const [appState, setAppState] = useState<AppState>({
    loggedIn: false,
    currentUser: "",
    currentRole: "admin",
    currentCred: null,
    guardianPatient: null,
  });
  const [page, setPage] = useState<Page>("dashboard");
  const [showNotif, setShowNotif] = useState(false);
  const [notifUnread, setNotifUnread] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [patientEditId, setPatientEditId] = useState<string | null>(null);
  const [viewPatientId, setViewPatientId] = useState<string | null>(null);
  const [viewPatientOpen, setViewPatientOpen] = useState(false);
  const [refillPatientId, setRefillPatientId] = useState<string | null>(null);
  const [refillOpen, setRefillOpen] = useState(false);
  const notifIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function refreshNotifCount() {
    const n = load<Notification>(KEYS.notifs).filter((x) => x.unread).length;
    setNotifUnread(n);
  }

  const navigate = useCallback((p: Page) => {
    setPage(p);
  }, []);

  function handleLogin(user: string, role: Role, cred: UserRecord) {
    seedData();
    let guardianPatient: Patient | null = null;
    if (role === "guardian") {
      const patients = load<Patient>(KEYS.patients);
      guardianPatient =
        patients.find((p) => p.guardianLogin === user) ?? patients[0] ?? null;
    }
    setAppState({
      loggedIn: true,
      currentUser: user,
      currentRole: role,
      currentCred: cred,
      guardianPatient,
    });

    const defaultPage: Record<Role, Page> = {
      admin: "dashboard",
      guardian: "g-overview",
      doctor: "doc-dashboard",
    };
    setPage(defaultPage[role]);
    setRefreshKey((k) => k + 1);
    refreshNotifCount();

    // Request browser notification permission
    if ("Notification" in window) {
      Notification.requestPermission().catch(() => {});
    }

    // Start medicine notification interval
    if (notifIntervalRef.current) clearInterval(notifIntervalRef.current);
    notifIntervalRef.current = setInterval(() => {
      if (!("Notification" in window) || Notification.permission !== "granted")
        return;
      const firedKey = NOTIF_FIRED_KEY();
      const fired: string[] = JSON.parse(
        localStorage.getItem(firedKey) ?? "[]",
      );
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();

      const checks = [
        {
          key: "morning",
          h: 8,
          m: 0,
          msg: "💊 Morning medicine time! Please give morning doses to all patients.",
        },
        {
          key: "afternoon",
          h: 13,
          m: 0,
          msg: "💊 Afternoon medicine time! Please give afternoon doses to all patients.",
        },
        {
          key: "evening",
          h: 19,
          m: 0,
          msg: "💊 Evening medicine time! Please give evening doses to all patients.",
        },
      ];
      for (const c of checks) {
        if (h === c.h && m === c.m && !fired.includes(c.key)) {
          new Notification("CareNest – Medicine Reminder", {
            body: c.msg,
            icon: "/favicon.ico",
          });
          addNotif("💊 Medicine Reminder", c.msg);
          fired.push(c.key);
          localStorage.setItem(firedKey, JSON.stringify(fired));
          refreshNotifCount();
        }
      }
    }, 60000);
  }

  function handleLogout() {
    if (notifIntervalRef.current) {
      clearInterval(notifIntervalRef.current);
      notifIntervalRef.current = null;
    }
    setAppState({
      loggedIn: false,
      currentUser: "",
      currentRole: "admin",
      currentCred: null,
      guardianPatient: null,
    });
    setShowNotif(false);
  }

  useEffect(() => {
    const n = load<Notification>(KEYS.notifs).filter((x) => x.unread).length;
    setNotifUnread(n);
    // biome-ignore lint/correctness/useExhaustiveDependencies: intentional refresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]); // refreshKey triggers re-read of notifs

  // Close notif panel on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest("#notif-panel-wrap") && !target.closest("#notif-btn"))
        setShowNotif(false);
    }
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  if (!appState.loggedIn) {
    return (
      <>
        <LoginPage onLogin={handleLogin} />
        <ToastContainer />
      </>
    );
  }

  const { currentRole, currentCred, guardianPatient, currentUser } = appState;
  const doctorName = currentCred?.fullName ?? currentCred?.name ?? "";

  function adminNav(): {
    label: string;
    icon: string;
    id: Page;
    badge?: number;
  }[] {
    const unreadMsgs = load<{ from: string }>(KEYS.messages).filter(
      (m) => m.from === "guardian",
    ).length;
    return [
      { label: "Dashboard", icon: "📊", id: "dashboard" },
      { label: "Patients", icon: "👤", id: "patients" },
      { label: "Medicine Tracker", icon: "💊", id: "medicine" },
      { label: "Consultations", icon: "📅", id: "schedule" },
      { label: "Messages", icon: "💬", id: "messages", badge: unreadMsgs },
      { label: "Staff Notes", icon: "📋", id: "staff-notes" },
      { label: "Emergency SOS", icon: "🚨", id: "emergency" },
    ];
  }

  function guardianNav(): {
    label: string;
    icon: string;
    id: Page;
    badge?: number;
  }[] {
    return [
      { label: "Overview", icon: "🏠", id: "g-overview" },
      { label: "Medicine Status", icon: "💊", id: "g-medicine" },
      { label: "Doctor Visits", icon: "📅", id: "g-schedule" },
      { label: "Chat with Staff", icon: "💬", id: "g-chat" },
      { label: "Emergency SOS", icon: "🚨", id: "emergency" },
    ];
  }

  function doctorNav(): {
    label: string;
    icon: string;
    id: Page;
    badge?: number;
  }[] {
    return [
      { label: "Overview", icon: "🩺", id: "doc-dashboard" },
      { label: "My Patients", icon: "👥", id: "doc-patients" },
      { label: "Prescriptions", icon: "📋", id: "doc-prescriptions" },
      { label: "My Schedule", icon: "📅", id: "doc-schedule" },
      { label: "Clinical Notes", icon: "📝", id: "doc-notes" },
    ];
  }

  const navItems =
    currentRole === "admin"
      ? adminNav()
      : currentRole === "guardian"
        ? guardianNav()
        : doctorNav();
  const isDoctor = currentRole === "doctor";

  function handleGlobalSearch(q: string) {
    if (!q) return;
    const found = load<Patient>(KEYS.patients).filter(
      (p) =>
        p.name.toLowerCase().includes(q.toLowerCase()) ||
        p.room.toLowerCase().includes(q.toLowerCase()),
    );
    if (found.length > 0) navigate("patients");
  }

  return (
    <div
      style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}
    >
      {/* TOPBAR */}
      <div className="cn-topbar">
        <div
          style={{
            fontFamily: "'Cormorant Garamond',serif",
            fontSize: "1.4rem",
            fontWeight: 700,
            color: "#84B59F",
            whiteSpace: "nowrap",
            letterSpacing: "-.01em",
          }}
        >
          Care<span style={{ color: "#c17d4a" }}>Nest</span>
        </div>
        <div
          style={{
            fontSize: ".72rem",
            padding: ".2rem .65rem",
            borderRadius: 99,
            fontWeight: 600,
            border: "1px solid",
            background: isDoctor
              ? "rgba(70,130,180,.18)"
              : "rgba(132,181,159,.15)",
            color: isDoctor ? "#7aaddd" : "#84B59F",
            borderColor: isDoctor
              ? "rgba(70,130,180,.3)"
              : "rgba(132,181,159,.25)",
          }}
        >
          {currentRole === "admin"
            ? "🛡️ Admin"
            : currentRole === "guardian"
              ? "👨‍👩‍👦 Guardian"
              : "🩺 Doctor"}
        </div>
        {currentRole !== "guardian" && (
          <div style={{ flex: 1, maxWidth: 360, position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: ".85rem",
                top: "50%",
                transform: "translateY(-50%)",
                fontSize: ".85rem",
                opacity: 0.4,
              }}
            >
              🔍
            </span>
            <input
              placeholder="Search patients…"
              style={{
                width: "100%",
                background: "rgba(255,255,255,.07)",
                border: "1px solid rgba(132,181,159,.15)",
                borderRadius: 99,
                padding: ".45rem 1rem .45rem 2.4rem",
                color: "#f5f0e8",
                fontSize: ".83rem",
                outline: "none",
                transition: "all .2s",
              }}
              onChange={(e) => handleGlobalSearch(e.target.value)}
              data-ocid="topbar.search_input"
            />
          </div>
        )}
        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: ".8rem",
          }}
        >
          {currentRole === "admin" && (
            <button
              type="button"
              onClick={() => navigate("emergency")}
              style={{
                background: "#c94f4f",
                color: "#fff",
                border: "none",
                padding: ".45rem 1.1rem",
                borderRadius: 99,
                fontSize: ".8rem",
                fontWeight: 700,
                letterSpacing: ".04em",
                display: "flex",
                alignItems: "center",
                gap: ".4rem",
                animation: "sosPulse 2s infinite",
                boxShadow: "0 3px 14px rgba(201,79,79,.4)",
                cursor: "pointer",
              }}
              data-ocid="topbar.sos_button"
            >
              🚨 SOS
            </button>
          )}
          <button
            id="notif-btn"
            type="button"
            style={{
              position: "relative",
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "rgba(255,255,255,.07)",
              border: "1px solid rgba(132,181,159,.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1rem",
              cursor: "pointer",
              transition: "all .2s",
              color: "white",
            }}
            onClick={() => setShowNotif((s) => !s)}
            aria-label="Notifications"
            data-ocid="topbar.notif_button"
          >
            🔔
            {notifUnread > 0 && (
              <div
                style={{
                  position: "absolute",
                  top: 7,
                  right: 7,
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: "#c94f4f",
                  animation: "pulse 2s infinite",
                }}
              />
            )}
          </button>
          <button
            type="button"
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".6rem",
              background: "rgba(255,255,255,.07)",
              border: "1px solid rgba(132,181,159,.15)",
              borderRadius: 99,
              padding: ".35rem .9rem .35rem .45rem",
              cursor: "pointer",
              transition: "all .2s",
            }}
            onClick={handleLogout}
            aria-label="Logout"
            data-ocid="topbar.user_chip"
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: isDoctor
                  ? "linear-gradient(135deg,#4682b4,#2c5f8c)"
                  : "#4e9b82",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: ".85rem",
                fontWeight: 700,
                color: "#fff",
              }}
            >
              {currentCred?.avatarEmoji ?? "👤"}
            </div>
            <span
              style={{
                fontSize: ".8rem",
                fontWeight: 600,
                color: "rgba(245,240,232,.8)",
              }}
            >
              {currentCred?.name ?? currentUser}
            </span>
            <span style={{ fontSize: ".7rem", color: "rgba(245,240,232,.4)" }}>
              ↩
            </span>
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS PANEL */}
      <div id="notif-panel-wrap">
        <NotifPanel open={showNotif} onClose={() => setShowNotif(false)} />
      </div>

      {/* LAYOUT */}
      <div style={{ display: "flex", paddingTop: 58, minHeight: "100vh" }}>
        {/* SIDEBAR */}
        <div className="cn-sidebar">
          {currentRole === "admin" && (
            <div className="cn-sidebar-section">Main</div>
          )}
          {navItems
            .slice(0, currentRole === "admin" ? 4 : navItems.length)
            .map((item) => (
              <button
                key={item.id}
                type="button"
                className={`cn-nav-item ${page === item.id ? (isDoctor ? "doctor-active active" : "active") : ""}`}
                onClick={() => navigate(item.id)}
                data-ocid={`nav.${item.id}`}
                style={{ width: "100%", textAlign: "left" }}
              >
                <span className="cn-nav-icon">{item.icon}</span>
                {item.label}
                {item.badge != null && item.badge > 0 && (
                  <span className="cn-nav-badge">{item.badge}</span>
                )}
              </button>
            ))}
          {currentRole === "admin" && (
            <>
              <div className="cn-sidebar-section">Communication</div>
              {navItems.slice(4, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`cn-nav-item ${page === item.id ? "active" : ""}`}
                  onClick={() => navigate(item.id)}
                  data-ocid={`nav.${item.id}`}
                  style={{ width: "100%", textAlign: "left" }}
                >
                  <span className="cn-nav-icon">{item.icon}</span>
                  {item.label}
                  {item.badge != null && item.badge > 0 && (
                    <span className="cn-nav-badge">{item.badge}</span>
                  )}
                </button>
              ))}
              <div className="cn-sidebar-section">Emergency</div>
              <button
                type="button"
                className={`cn-nav-item ${page === "emergency" ? "active" : ""}`}
                onClick={() => navigate("emergency")}
                data-ocid="nav.emergency"
                style={{ width: "100%", textAlign: "left" }}
              >
                <span className="cn-nav-icon">🚨</span>Emergency SOS
              </button>
            </>
          )}
          {currentRole === "guardian" && (
            <>
              <div
                className="cn-sidebar-section"
                style={{ marginTop: ".5rem" }}
              >
                Communication
              </div>
              <button
                type="button"
                className={`cn-nav-item ${page === "g-chat" ? "active" : ""}`}
                onClick={() => navigate("g-chat")}
                data-ocid="nav.g-chat"
                style={{ width: "100%", textAlign: "left" }}
              >
                <span className="cn-nav-icon">💬</span>Chat with Staff
              </button>
              <div className="cn-sidebar-section">Emergency</div>
              <button
                type="button"
                className={`cn-nav-item ${page === "emergency" ? "active" : ""}`}
                onClick={() => navigate("emergency")}
                data-ocid="nav.g-emergency"
                style={{ width: "100%", textAlign: "left" }}
              >
                <span className="cn-nav-icon">🚨</span>Emergency SOS
              </button>
            </>
          )}
          {isDoctor && (
            <>
              <div
                className="cn-sidebar-section"
                style={{ marginTop: ".5rem" }}
              >
                Communication
              </div>
              <button
                type="button"
                className={`cn-nav-item ${page === "doc-notes" ? "doctor-active active" : ""}`}
                onClick={() => navigate("doc-notes")}
                data-ocid="nav.doc-notes"
                style={{ width: "100%", textAlign: "left" }}
              >
                <span className="cn-nav-icon">📝</span>Clinical Notes
              </button>
            </>
          )}
        </div>

        {/* MAIN CONTENT */}
        <div className="cn-main">
          {/* Admin pages */}
          {page === "dashboard" && currentRole === "admin" && (
            <Dashboard navigate={navigate as (p: string) => void} />
          )}
          {page === "patients" && currentRole === "admin" && (
            <PatientsPage
              refreshKey={refreshKey}
              onView={(id) => {
                setViewPatientId(id);
                setViewPatientOpen(true);
              }}
              onEdit={(id) => {
                setPatientEditId(id);
                setPatientModalOpen(true);
              }}
              onAdd={() => {
                setPatientEditId(null);
                setPatientModalOpen(true);
              }}
              onRefill={(id) => {
                setRefillPatientId(id);
                setRefillOpen(true);
              }}
            />
          )}
          {page === "medicine" && (
            <MedicineTracker
              refreshKey={refreshKey}
              onRefill={(id) => {
                setRefillPatientId(id);
                setRefillOpen(true);
              }}
            />
          )}
          {page === "schedule" && currentRole === "admin" && (
            <SchedulePage refreshKey={refreshKey} />
          )}
          {page === "messages" && currentRole === "admin" && (
            <MessagesPage currentUser={currentUser} refreshKey={refreshKey} />
          )}
          {page === "staff-notes" && currentRole === "admin" && (
            <StaffNotesPage currentUser={currentUser} refreshKey={refreshKey} />
          )}
          {page === "emergency" && <EmergencyPage />}

          {/* Guardian pages */}
          {page === "g-overview" && currentRole === "guardian" && (
            <GuardianOverview
              guardianPatient={guardianPatient}
              refreshKey={refreshKey}
            />
          )}
          {page === "g-medicine" && currentRole === "guardian" && (
            <GuardianMedicine
              guardianPatient={guardianPatient}
              refreshKey={refreshKey}
            />
          )}
          {page === "g-schedule" && currentRole === "guardian" && (
            <GuardianSchedule
              guardianPatient={guardianPatient}
              refreshKey={refreshKey}
            />
          )}
          {page === "g-chat" && currentRole === "guardian" && (
            <GuardianChat
              guardianPatient={guardianPatient}
              refreshKey={refreshKey}
            />
          )}

          {/* Doctor pages */}
          {page === "doc-dashboard" && isDoctor && (
            <DocDashboard
              doctorName={doctorName}
              doctorUsername={currentUser}
              refreshKey={refreshKey}
              navigate={navigate as (p: string) => void}
            />
          )}
          {page === "doc-patients" && isDoctor && (
            <DocPatients doctorName={doctorName} refreshKey={refreshKey} />
          )}
          {page === "doc-prescriptions" && isDoctor && (
            <DocPrescriptions doctorName={doctorName} refreshKey={refreshKey} />
          )}
          {page === "doc-schedule" && isDoctor && (
            <DocSchedule doctorName={doctorName} refreshKey={refreshKey} />
          )}
          {page === "doc-notes" && isDoctor && (
            <DocNotes doctorName={doctorName} refreshKey={refreshKey} />
          )}
        </div>
      </div>

      {/* Modals */}
      <PatientModal
        open={patientModalOpen}
        editId={patientEditId}
        onClose={() => {
          setPatientModalOpen(false);
          setPatientEditId(null);
        }}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
      <ViewPatientModal
        open={viewPatientOpen}
        patientId={viewPatientId}
        onClose={() => {
          setViewPatientOpen(false);
          setViewPatientId(null);
        }}
        onEdit={(id) => {
          setPatientEditId(id);
          setPatientModalOpen(true);
        }}
        onRefill={(id) => {
          setRefillPatientId(id);
          setRefillOpen(true);
        }}
        onNavigate={(p) => navigate(p as Page)}
      />
      <RefillModal
        open={refillOpen}
        patientId={refillPatientId}
        onClose={() => {
          setRefillOpen(false);
          setRefillPatientId(null);
        }}
        onRefilled={() => setRefreshKey((k) => k + 1)}
      />

      <ToastContainer />
    </div>
  );
}
