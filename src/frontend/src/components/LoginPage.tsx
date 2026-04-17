import { useState } from "react";
import {
  KEYS,
  type Patient,
  type Role,
  type UserRecord,
  checkPass,
  getAllUsers,
  load,
  save,
  seedData,
  setPassword,
  uid,
} from "../types/data";

interface LoginProps {
  onLogin: (user: string, role: Role, cred: UserRecord) => void;
}

const AVATARS = ["👤", "👩‍⚕️", "👨‍⚕️", "🧑‍💼", "👨‍👩‍👦"];

function FloatInput({
  id,
  label,
  type = "text",
  value,
  onChange,
  onKeyDown,
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
}) {
  return (
    <div style={{ position: "relative", marginBottom: "1.1rem" }}>
      <input
        id={id}
        className="cn-fl-input"
        type={type}
        placeholder=" "
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        autoComplete="off"
      />
      <label htmlFor={id} className="cn-fl-label">
        {label}
      </label>
    </div>
  );
}

export function LoginPage({ onLogin }: LoginProps) {
  const [form, setForm] = useState<"signin" | "forgot" | "register">("signin");
  const [loginRole, setLoginRole] = useState<Role>("admin");
  const [loginUser, setLoginUser] = useState("admin");
  const [loginPass, setLoginPass] = useState("admin123");
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Forgot
  const [fpUser, setFpUser] = useState("");
  const [fpNew, setFpNew] = useState("");
  const [fpConfirm, setFpConfirm] = useState("");
  const [fpError, setFpError] = useState("");
  const [fpSuccess, setFpSuccess] = useState(false);

  // Register
  const [regRole, setRegRole] = useState<Role>("admin");
  const [regFirst, setRegFirst] = useState("");
  const [regLast, setRegLast] = useState("");
  const [regUser, setRegUser] = useState("");
  const [regSpecialty, setRegSpecialty] = useState("");
  const [regPass, setRegPass] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regAvatar, setRegAvatar] = useState(0);
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState(false);
  const [regLinkedPatient, setRegLinkedPatient] = useState("");
  const [regAssignedPatients, setRegAssignedPatients] = useState<string[]>([]);
  const [passStrength, setPassStrength] = useState(0);

  const patients = load<Patient>(KEYS.patients);

  function setRole(role: Role) {
    setLoginRole(role);
    const defaults: Record<Role, [string, string]> = {
      admin: ["admin", "admin123"],
      guardian: ["guardian", "guardian123"],
      doctor: ["dr.anitha", "doc123"],
    };
    const [u, p] = defaults[role];
    setLoginUser(u);
    setLoginPass(p);
  }

  function doLogin() {
    const user = loginUser.trim().toLowerCase();
    const cred = getAllUsers()[user];
    if (!cred || !checkPass(user, loginPass)) {
      setLoginError("Invalid credentials. Please try again.");
      setTimeout(() => setLoginError(""), 3000);
      return;
    }
    onLogin(user, cred.role, cred);
  }

  function doForgot() {
    setFpError("");
    setFpSuccess(false);
    const user = fpUser.trim().toLowerCase();
    if (!user || !fpNew || !fpConfirm) {
      setFpError("Please fill all fields.");
      return;
    }
    if (fpNew !== fpConfirm) {
      setFpError("Passwords do not match.");
      return;
    }
    if (fpNew.length < 5) {
      setFpError("Password must be at least 5 characters.");
      return;
    }
    if (!getAllUsers()[user]) {
      setFpError("Username not found.");
      return;
    }
    setPassword(user, fpNew);
    setFpSuccess(true);
    setTimeout(() => setForm("signin"), 2500);
  }

  function calcStrength(v: string): number {
    let s = 0;
    if (v.length >= 6) s++;
    if (v.length >= 10) s++;
    if (/[A-Z]/.test(v) && /[0-9]/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v)) s++;
    return s;
  }

  function doRegister() {
    setRegError("");
    setRegSuccess(false);
    if (!regFirst || !regLast || !regUser || !regPass) {
      setRegError("Please fill all required fields.");
      return;
    }
    if (regPass !== regConfirm) {
      setRegError("Passwords do not match.");
      return;
    }
    if (regPass.length < 5) {
      setRegError("Password must be at least 5 characters.");
      return;
    }
    if (getAllUsers()[regUser.toLowerCase()]) {
      setRegError("Username already taken. Choose another.");
      return;
    }
    if (regRole === "doctor" && !regSpecialty) {
      setRegError("Please enter the medical specialty.");
      return;
    }

    const fullName = `${regFirst} ${regLast}`;
    const displayName = regRole === "doctor" ? `Dr. ${fullName}` : fullName;
    const users = load<UserRecord>(KEYS.users);
    users.push({
      username: regUser.toLowerCase(),
      pass: regPass,
      role: regRole,
      name: displayName,
      fullName: displayName,
      specialty: regSpecialty,
      avatarEmoji: AVATARS[regAvatar],
    });
    save(KEYS.users, users);

    // Link guardian to patient
    if (regRole === "guardian" && regLinkedPatient) {
      const allP = load<Patient>(KEYS.patients);
      const idx = allP.findIndex((p) => p.id === regLinkedPatient);
      if (idx > -1) {
        allP[idx].guardianLogin = regUser.toLowerCase();
        save(KEYS.patients, allP);
      }
    }

    // Assign doctor to patients
    if (regRole === "doctor" && regAssignedPatients.length > 0) {
      const allP = load<Patient>(KEYS.patients);
      for (const pid of regAssignedPatients) {
        const idx = allP.findIndex((p) => p.id === pid);
        if (idx > -1) allP[idx].doctor = displayName;
      }
      save(KEYS.patients, allP);
    }

    setRegSuccess(true);
    setTimeout(() => setForm("signin"), 2000);
  }

  const userStatus = regUser
    ? getAllUsers()[regUser.toLowerCase()]
      ? { ok: false, msg: "⚠ Username already taken" }
      : { ok: true, msg: "✓ Username available" }
    : null;

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        background: "#0d1f1a",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Left panel */}
      <div className="cn-login-left">
        <div
          style={{
            position: "absolute",
            width: 500,
            height: 500,
            top: -100,
            right: -200,
            borderRadius: "50%",
            background:
              "radial-gradient(circle,rgba(78,155,130,.12) 0%,transparent 70%)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 300,
            height: 300,
            bottom: -100,
            left: -100,
            borderRadius: "50%",
            background:
              "radial-gradient(circle,rgba(193,125,74,.08) 0%,transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            position: "relative",
            zIndex: 2,
            animation: "fadeInDown .6s ease both",
          }}
        >
          <div
            style={{
              fontFamily: "'Cormorant Garamond',serif",
              fontSize: "2.6rem",
              fontWeight: 700,
              color: "#fff",
              lineHeight: 1,
              marginBottom: ".4rem",
              letterSpacing: "-.02em",
            }}
          >
            Care<span style={{ color: "#84B59F" }}>Nest</span>
          </div>
          <div
            style={{
              fontSize: ".82rem",
              color: "rgba(132,181,159,.6)",
              letterSpacing: ".12em",
              textTransform: "uppercase",
            }}
          >
            Old Age Care Center System
          </div>
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            flexDirection: "column",
            gap: "1.2rem",
            animation: "fadeInUp .6s ease .2s both",
          }}
        >
          {[
            {
              icon: "💊",
              title: "Medicine Course Tracking",
              sub: "Monitor exact pill counts, refill status and course completion for every patient",
            },
            {
              icon: "📋",
              title: "Clinical Notes & Prescriptions",
              sub: "Doctors can post clinical observations and prescriptions in real-time",
            },
            {
              icon: "💬",
              title: "Guardian Communication",
              sub: "Seamless messaging between families and the care team, always connected",
            },
            {
              icon: "🚨",
              title: "Emergency SOS Alerts",
              sub: "One-tap ambulance alerts that instantly notify all guardians and staff",
            },
          ].map((f, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: ".9rem",
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: "rgba(132,181,159,.12)",
                  border: "1px solid rgba(132,181,159,.18)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1rem",
                  flexShrink: 0,
                }}
              >
                {f.icon}
              </div>
              <div>
                <div
                  style={{
                    fontSize: ".88rem",
                    fontWeight: 600,
                    color: "rgba(245,240,232,.85)",
                    marginBottom: ".15rem",
                  }}
                >
                  {f.title}
                </div>
                <div
                  style={{
                    fontSize: ".75rem",
                    color: "rgba(132,181,159,.5)",
                    lineHeight: 1.5,
                  }}
                >
                  {f.sub}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 2,
            animation: "fadeInUp .6s ease .35s both",
          }}
        >
          <div
            style={{
              fontSize: ".72rem",
              color: "rgba(132,181,159,.35)",
              marginBottom: ".8rem",
              textTransform: "uppercase",
              letterSpacing: ".08em",
            }}
          >
            Trusted by care facilities
          </div>
          <div style={{ display: "flex", gap: "2rem" }}>
            {[
              { v: "98%", l: "Uptime" },
              { v: "4.9★", l: "Rating" },
              { v: "24/7", l: "Support" },
            ].map((s) => (
              <div key={s.l}>
                <div
                  style={{
                    fontFamily: "'Cormorant Garamond',serif",
                    fontSize: "1.8rem",
                    fontWeight: 700,
                    color: "#84B59F",
                  }}
                >
                  {s.v}
                </div>
                <div
                  style={{
                    fontSize: ".7rem",
                    color: "rgba(132,181,159,.4)",
                    textTransform: "uppercase",
                    letterSpacing: ".08em",
                    marginTop: ".1rem",
                  }}
                >
                  {s.l}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2.5rem",
          background: "#f5f0e8",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -1,
            top: 0,
            bottom: 0,
            width: 2,
            background:
              "linear-gradient(to bottom,transparent,#84B59F,transparent)",
            opacity: 0.25,
          }}
        />

        <div style={{ width: "100%", maxWidth: 420 }}>
          {/* SIGN IN */}
          {form === "signin" && (
            <div className="animate-login">
              <div
                style={{
                  fontFamily: "'Cormorant Garamond',serif",
                  fontSize: "2rem",
                  fontWeight: 700,
                  color: "#1a3a30",
                  marginBottom: ".3rem",
                  lineHeight: 1.2,
                }}
              >
                Welcome back
              </div>
              <div
                style={{
                  fontSize: ".83rem",
                  color: "#7a8c7e",
                  marginBottom: "2rem",
                }}
              >
                Sign in to your CareNest account
              </div>

              <div
                style={{
                  display: "flex",
                  gap: ".5rem",
                  marginBottom: "1.8rem",
                  flexWrap: "wrap",
                }}
              >
                {(["admin", "guardian", "doctor"] as Role[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`cn-role-pill ${loginRole === r ? "active" : ""}`}
                    onClick={() => setRole(r)}
                    data-ocid={`login.role.${r}`}
                  >
                    {r === "admin"
                      ? "🛡️ Admin"
                      : r === "guardian"
                        ? "👨‍👩‍👦 Guardian"
                        : "🩺 Doctor"}
                  </button>
                ))}
              </div>

              <FloatInput
                id="login-user"
                label="Username"
                value={loginUser}
                onChange={setLoginUser}
              />
              <div style={{ position: "relative" }}>
                <FloatInput
                  id="login-pass"
                  label="Password"
                  type={showPass ? "text" : "password"}
                  value={loginPass}
                  onChange={setLoginPass}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") doLogin();
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  style={{
                    position: "absolute",
                    right: ".9rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    opacity: 0.4,
                    fontSize: ".9rem",
                    padding: ".2rem",
                    transition: "opacity .2s",
                  }}
                >
                  👁
                </button>
              </div>

              {loginError && (
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid rgba(201,79,79,.25)",
                    color: "#c94f4f",
                    borderRadius: 10,
                    padding: ".65rem 1rem",
                    fontSize: ".82rem",
                    marginBottom: ".8rem",
                    animation: "fadeInDown .3s ease",
                  }}
                >
                  {loginError}
                </div>
              )}

              <button
                type="button"
                className="cn-btn cn-btn-primary cn-btn-full"
                onClick={doLogin}
                data-ocid="login.submit_button"
              >
                Sign In →
              </button>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginTop: "1rem",
                  flexWrap: "wrap",
                  gap: ".5rem",
                }}
              >
                <button
                  type="button"
                  onClick={() => setForm("forgot")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#4e9b82",
                    cursor: "pointer",
                    fontSize: ".82rem",
                    fontWeight: 600,
                  }}
                  data-ocid="login.forgot_link"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => setForm("register")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#c17d4a",
                    cursor: "pointer",
                    fontSize: ".82rem",
                    fontWeight: 600,
                  }}
                  data-ocid="login.register_link"
                >
                  + Create New User
                </button>
              </div>
            </div>
          )}

          {/* FORGOT PASSWORD */}
          {form === "forgot" && (
            <div className="animate-login">
              <button
                type="button"
                onClick={() => setForm("signin")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#7a8c7e",
                  cursor: "pointer",
                  fontSize: ".82rem",
                  fontWeight: 600,
                  marginBottom: "1.5rem",
                  display: "flex",
                  alignItems: "center",
                  gap: ".3rem",
                }}
              >
                ← Back to Sign In
              </button>
              <div
                style={{
                  fontFamily: "'Cormorant Garamond',serif",
                  fontSize: "2rem",
                  fontWeight: 700,
                  color: "#1a3a30",
                  marginBottom: ".3rem",
                }}
              >
                Reset Password
              </div>
              <div
                style={{
                  fontSize: ".83rem",
                  color: "#7a8c7e",
                  marginBottom: "2rem",
                }}
              >
                Enter your username and set a new password
              </div>
              <FloatInput
                id="fp-username"
                label="Username"
                value={fpUser}
                onChange={setFpUser}
              />
              <FloatInput
                id="fp-newpass"
                label="New Password"
                type="password"
                value={fpNew}
                onChange={setFpNew}
              />
              <FloatInput
                id="fp-confirm"
                label="Confirm New Password"
                type="password"
                value={fpConfirm}
                onChange={setFpConfirm}
              />
              {fpError && (
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid rgba(201,79,79,.25)",
                    color: "#c94f4f",
                    borderRadius: 10,
                    padding: ".65rem 1rem",
                    fontSize: ".82rem",
                    marginBottom: ".8rem",
                  }}
                >
                  {fpError}
                </div>
              )}
              {fpSuccess && (
                <div
                  style={{
                    background: "rgba(78,155,130,.08)",
                    border: "1px solid rgba(78,155,130,.25)",
                    color: "#4e9b82",
                    borderRadius: 10,
                    padding: ".65rem 1rem",
                    fontSize: ".82rem",
                    marginBottom: ".8rem",
                  }}
                >
                  ✅ Password updated! Redirecting to sign in…
                </div>
              )}
              <button
                type="button"
                className="cn-btn cn-btn-primary cn-btn-full"
                onClick={doForgot}
              >
                Update Password
              </button>
            </div>
          )}

          {/* REGISTER */}
          {form === "register" && (
            <div
              className="animate-login"
              style={{
                maxHeight: "80vh",
                overflowY: "auto",
                paddingRight: ".3rem",
              }}
            >
              <button
                type="button"
                onClick={() => setForm("signin")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#7a8c7e",
                  cursor: "pointer",
                  fontSize: ".82rem",
                  fontWeight: 600,
                  marginBottom: "1.5rem",
                }}
              >
                ← Back to Sign In
              </button>
              <div
                style={{
                  fontFamily: "'Cormorant Garamond',serif",
                  fontSize: "2rem",
                  fontWeight: 700,
                  color: "#1a3a30",
                  marginBottom: ".3rem",
                }}
              >
                Create Account
              </div>
              <div
                style={{
                  fontSize: ".83rem",
                  color: "#7a8c7e",
                  marginBottom: "1.5rem",
                }}
              >
                Register a new staff or guardian account
              </div>

              <div style={{ marginBottom: "1.2rem" }}>
                <div
                  className="cn-form-label"
                  style={{ marginBottom: ".5rem" }}
                >
                  Account Role
                </div>
                <div
                  style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}
                >
                  {(["admin", "guardian", "doctor"] as Role[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`cn-role-pill ${regRole === r ? "active" : ""}`}
                      onClick={() => setRegRole(r)}
                      data-ocid={`register.role.${r}`}
                    >
                      {r === "admin"
                        ? "🛡️ Admin"
                        : r === "guardian"
                          ? "👨‍👩‍👦 Guardian"
                          : "🩺 Doctor"}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: ".8rem",
                  marginBottom: ".8rem",
                }}
              >
                <div style={{ position: "relative" }}>
                  <input
                    id="reg-firstname"
                    className="cn-fl-input"
                    placeholder=" "
                    value={regFirst}
                    onChange={(e) => setRegFirst(e.target.value)}
                  />
                  <label htmlFor="reg-firstname" className="cn-fl-label">
                    First Name
                  </label>
                </div>
                <div style={{ position: "relative" }}>
                  <input
                    id="reg-lastname"
                    className="cn-fl-input"
                    placeholder=" "
                    value={regLast}
                    onChange={(e) => setRegLast(e.target.value)}
                  />
                  <label htmlFor="reg-lastname" className="cn-fl-label">
                    Last Name
                  </label>
                </div>
              </div>

              <div style={{ position: "relative", marginBottom: ".4rem" }}>
                <input
                  id="reg-username"
                  className="cn-fl-input"
                  placeholder=" "
                  value={regUser}
                  onChange={(e) => setRegUser(e.target.value)}
                />
                <label htmlFor="reg-username" className="cn-fl-label">
                  Username
                </label>
              </div>
              {userStatus && (
                <div
                  style={{
                    fontSize: ".7rem",
                    marginBottom: ".8rem",
                    color: userStatus.ok ? "#4e9b82" : "#c94f4f",
                  }}
                >
                  {userStatus.msg}
                </div>
              )}

              {regRole === "doctor" && (
                <div style={{ position: "relative", marginBottom: "1.1rem" }}>
                  <input
                    id="reg-specialty"
                    className="cn-fl-input"
                    placeholder=" "
                    value={regSpecialty}
                    onChange={(e) => setRegSpecialty(e.target.value)}
                  />
                  <label htmlFor="reg-specialty" className="cn-fl-label">
                    Medical Specialty
                  </label>
                </div>
              )}

              {/* Guardian patient selection */}
              {regRole === "guardian" && patients.length > 0 && (
                <div className="cn-form-group" style={{ marginBottom: "1rem" }}>
                  <label htmlFor="reg-linked-patient" className="cn-form-label">
                    Link to Patient
                  </label>
                  <select
                    id="reg-linked-patient"
                    className="cn-form-control"
                    value={regLinkedPatient}
                    onChange={(e) => setRegLinkedPatient(e.target.value)}
                    data-ocid="register.linked_patient.select"
                  >
                    <option value="">Select patient (optional)…</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.room})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Doctor patient assignment */}
              {regRole === "doctor" && patients.length > 0 && (
                <div className="cn-form-group" style={{ marginBottom: "1rem" }}>
                  <label className="cn-form-label">Assign Patients</label>
                  <div
                    style={{
                      background: "var(--cn-warm)",
                      borderRadius: 10,
                      padding: ".6rem",
                      border: "1px solid var(--cn-border)",
                      maxHeight: 140,
                      overflowY: "auto",
                    }}
                  >
                    {patients.map((p) => (
                      <label
                        key={p.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: ".5rem",
                          padding: ".35rem .4rem",
                          cursor: "pointer",
                          fontSize: ".84rem",
                          color: "var(--cn-text)",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={regAssignedPatients.includes(p.id)}
                          onChange={(e) => {
                            if (e.target.checked)
                              setRegAssignedPatients((prev) => [...prev, p.id]);
                            else
                              setRegAssignedPatients((prev) =>
                                prev.filter((x) => x !== p.id),
                              );
                          }}
                          style={{ accentColor: "#4e9b82" }}
                          data-ocid={`register.assign_patient.${patients.indexOf(p) + 1}`}
                        />
                        {p.name}{" "}
                        <span className="cn-tag" style={{ fontSize: ".68rem" }}>
                          {p.room}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ position: "relative", marginBottom: ".4rem" }}>
                <input
                  id="reg-pass"
                  className="cn-fl-input"
                  type="password"
                  placeholder=" "
                  value={regPass}
                  onChange={(e) => {
                    setRegPass(e.target.value);
                    setPassStrength(calcStrength(e.target.value));
                  }}
                  style={{ paddingRight: "2.6rem" }}
                />
                <label htmlFor="reg-pass" className="cn-fl-label">
                  Password
                </label>
              </div>
              {regPass && (
                <div style={{ marginBottom: ".8rem" }}>
                  <div
                    style={{ display: "flex", gap: 3, marginBottom: ".3rem" }}
                  >
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`cn-pass-seg ${i < passStrength ? (passStrength <= 1 ? "weak" : passStrength <= 2 ? "fair" : "strong") : ""}`}
                      />
                    ))}
                  </div>
                  <div style={{ fontSize: ".7rem", color: "#7a8c7e" }}>
                    Password strength:{" "}
                    {passStrength <= 1
                      ? "Weak"
                      : passStrength <= 2
                        ? "Fair"
                        : "Strong"}
                  </div>
                </div>
              )}

              <div style={{ position: "relative", marginBottom: "1rem" }}>
                <input
                  id="reg-confirm"
                  className="cn-fl-input"
                  type="password"
                  placeholder=" "
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                />
                <label htmlFor="reg-confirm" className="cn-fl-label">
                  Confirm Password
                </label>
              </div>

              <div style={{ marginBottom: "1rem" }}>
                <div
                  className="cn-form-label"
                  style={{ marginBottom: ".5rem" }}
                >
                  Avatar
                </div>
                <div
                  style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}
                >
                  {AVATARS.map((a, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`cn-avatar-opt ${regAvatar === i ? "selected" : ""}`}
                      onClick={() => setRegAvatar(i)}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              {regError && (
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid rgba(201,79,79,.25)",
                    color: "#c94f4f",
                    borderRadius: 10,
                    padding: ".65rem 1rem",
                    fontSize: ".82rem",
                    marginBottom: ".8rem",
                  }}
                >
                  {regError}
                </div>
              )}
              {regSuccess && (
                <div
                  style={{
                    background: "rgba(78,155,130,.08)",
                    border: "1px solid rgba(78,155,130,.25)",
                    color: "#4e9b82",
                    borderRadius: 10,
                    padding: ".65rem 1rem",
                    fontSize: ".82rem",
                    marginBottom: ".8rem",
                  }}
                >
                  ✅ Account created! You can now sign in.
                </div>
              )}
              <button
                type="button"
                className="cn-btn cn-btn-primary cn-btn-full"
                onClick={doRegister}
                data-ocid="register.submit_button"
              >
                Create Account →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Re-export seedData from data module so App doesn't need to import from 2 places
export { seedData };
