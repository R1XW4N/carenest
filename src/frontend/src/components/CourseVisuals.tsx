import { type CourseInfo, type Patient, getCourseInfo } from "../types/data";

type DoseTime = "morning" | "afternoon" | "evening";

interface PillBottleProps {
  p: Patient;
  dose: DoseTime;
  label?: string;
}

export function PillBottle({ p, dose, label }: PillBottleProps) {
  const c: CourseInfo = getCourseInfo(p, dose);
  const fillH = Math.round(c.pct * 0.44);
  return (
    <div className="cn-pill-bottle">
      <div className={`cn-bottle-cap cn-cap-${c.level}`} />
      <div className="cn-bottle-body">
        <div
          className={`cn-bottle-fill cn-fill-${c.level}`}
          style={{ height: fillH }}
        />
      </div>
      <div className="cn-bottle-count">{c.remaining}</div>
      <div className="cn-bottle-label">{label ?? "pills"}</div>
    </div>
  );
}

interface CourseBarProps {
  p: Patient;
  dose: DoseTime;
  showDetails?: boolean;
}

export function CourseBar({ p, dose, showDetails }: CourseBarProps) {
  const c = getCourseInfo(p, dose);
  const badgeCls =
    c.level === "red"
      ? "cn-badge-red"
      : c.level === "orange"
        ? "cn-badge-orange"
        : "cn-badge-green";
  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: ".3rem",
        }}
      >
        <span className={`cn-badge ${badgeCls}`} style={{ fontSize: ".65rem" }}>
          {c.isEmpty
            ? "⚠ Empty"
            : c.needsRefill
              ? "⚠ Refill Soon"
              : `${c.daysLeft}d supply`}
        </span>
        <span style={{ fontSize: ".72rem", color: "var(--cn-muted)" }}>
          {c.remaining}/{c.total} pills
        </span>
      </div>
      <div className="cn-course-bar-track">
        <div
          className={`cn-course-bar-fill cn-bar-${c.level}`}
          style={{ width: `${c.pct}%` }}
        />
      </div>
      {showDetails && (
        <div
          style={{
            display: "flex",
            gap: ".5rem",
            flexWrap: "wrap",
            marginTop: ".4rem",
            fontSize: ".72rem",
            color: "var(--cn-muted)",
          }}
        >
          <span>
            📦 Total: <b>{c.total}</b>
          </span>
          <span>
            ✅ Given: <b>{c.given}</b>
          </span>
          {c.needsRefill && (
            <span style={{ color: "var(--cn-red)", fontWeight: 600 }}>
              🔴 Refill at ≤{c.refillAt} pills
            </span>
          )}
        </div>
      )}
    </div>
  );
}

interface MiniCourseBarProps {
  p: Patient;
  dose: DoseTime;
  width?: number;
}

export function MiniCourseBar({ p, dose, width = 80 }: MiniCourseBarProps) {
  const c = getCourseInfo(p, dose);
  const badgeCls =
    c.level === "red"
      ? "cn-badge-red"
      : c.level === "orange"
        ? "cn-badge-orange"
        : "cn-badge-blue";
  return (
    <div>
      <span
        className={`cn-badge ${badgeCls}`}
        style={{ fontSize: ".62rem", cursor: "pointer" }}
      >
        {c.remaining} left
      </span>
      <div
        className="cn-course-bar-track"
        style={{ width, marginTop: ".3rem" }}
      >
        <div
          className={`cn-course-bar-fill cn-bar-${c.level}`}
          style={{ width: `${c.pct}%` }}
        />
      </div>
    </div>
  );
}
