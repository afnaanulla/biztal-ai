import { AlertTriangle, XCircle } from "lucide-react";

interface ValidationError {
  field: string;
  rule: string;
  message: string;
  severity: "error" | "warning";
}

interface ValidationAlertProps {
  errors: ValidationError[];
}

export default function ValidationAlert({ errors }: ValidationAlertProps) {
  if (!errors || errors.length === 0) return null;

  const errs = errors.filter((e) => e.severity === "error");
  const warns = errors.filter((e) => e.severity === "warning");

  return (
    <div className="flex flex-col gap-1 mt-1">
      {errs.map((e, i) => (
        <div
          key={i}
          className="flex items-start gap-1.5 rounded px-2 py-1 text-xs"
          style={{ background: "rgba(239,68,68,0.08)", color: "#f87171" }}
        >
          <XCircle size={11} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{e.message}</span>
        </div>
      ))}
      {warns.map((w, i) => (
        <div
          key={i}
          className="flex items-start gap-1.5 rounded px-2 py-1 text-xs"
          style={{ background: "rgba(245,158,11,0.08)", color: "#fbbf24" }}
        >
          <AlertTriangle size={11} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{w.message}</span>
        </div>
      ))}
    </div>
  );
}
