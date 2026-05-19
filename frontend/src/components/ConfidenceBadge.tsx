interface ConfidenceBadgeProps {
  score?: number | null;
  field?: string;
  showScore?: boolean;
}

export default function ConfidenceBadge({
  score,
  field,
  showScore = true,
}: ConfidenceBadgeProps) {
  if (score === null || score === undefined) {
    return (
      <span
        className="badge"
        style={{ background: "rgba(100,116,139,0.15)", color: "var(--text-muted)" }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "var(--text-muted)",
            display: "inline-block",
          }}
        />
        N/A
      </span>
    );
  }

  const pct = Math.round(score * 100);
  let color: string;
  let bg: string;
  let dot: string;
  let label: string;

  if (score >= 0.85) {
    color = "#10b981";
    bg = "rgba(16,185,129,0.12)";
    dot = "#10b981";
    label = "High";
  } else if (score >= 0.6) {
    color = "#f59e0b";
    bg = "rgba(245,158,11,0.12)";
    dot = "#f59e0b";
    label = "Med";
  } else {
    color = "#ef4444";
    bg = "rgba(239,68,68,0.12)";
    dot = "#ef4444";
    label = "Low";
  }

  return (
    <span className="badge" style={{ background: bg, color }}>
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: dot,
          display: "inline-block",
          flexShrink: 0,
        }}
      />
      {showScore ? `${pct}%` : label}
    </span>
  );
}
