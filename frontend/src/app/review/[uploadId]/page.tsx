"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Save,
  Eye,
  Loader2,
} from "lucide-react";
import ConfidenceBadge from "@/components/ConfidenceBadge";
import ValidationAlert from "@/components/ValidationAlert";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const FIELDS = [
  { key: "date", label: "Date" },
  { key: "shift", label: "Shift" },
  { key: "emp_no", label: "Emp No" },
  { key: "opn_code", label: "Opn Code" },
  { key: "machine_no", label: "Machine No" },
  { key: "work_order_no", label: "Work Order" },
  { key: "qty_produced", label: "Qty Produced" },
  { key: "time_taken", label: "Time (hrs)" },
] as const;

type FieldKey = (typeof FIELDS)[number]["key"];

interface ValidationError {
  field: string;
  rule: string;
  message: string;
  severity: "error" | "warning";
}

// Renamed to avoid conflict with TypeScript built-in Record<K,V>
interface ExtractedRecord {
  id: number;
  upload_id: number;
  row_number: number;
  date: string | null;
  shift: string | null;
  emp_no: string | null;
  opn_code: string | null;
  machine_no: string | null;
  work_order_no: string | null;
  qty_produced: string | null;
  time_taken: string | null;
  confidence_scores: { [key: string]: number } | null;
  validation_errors: ValidationError[] | null;
  is_reviewed: boolean;
  avg_confidence: number;
  has_errors: boolean;
  has_warnings: boolean;
}

interface UploadInfo {
  id: number;
  original_filename: string;
  file_path: string;
  file_type: string;
  status: string;
  uploaded_at: string;
}

type EditMap = { [recordId: number]: Partial<ExtractedRecord> };
type BoolMap = { [recordId: number]: boolean };

export default function ReviewPage() {
  const { uploadId } = useParams<{ uploadId: string }>();
  const [upload, setUpload] = useState<UploadInfo | null>(null);
  const [records, setRecords] = useState<ExtractedRecord[]>([]);
  const [edits, setEdits] = useState<EditMap>({});
  const [saving, setSaving] = useState<BoolMap>({});
  const [approving, setApproving] = useState<BoolMap>({});
  const [loading, setLoading] = useState(true);
  const [showImage, setShowImage] = useState(true);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  useEffect(() => {
    Promise.all([
      fetch(`${API}/uploads`).then((r) => r.json()),
      fetch(`${API}/records/${uploadId}`).then((r) => r.json()),
    ])
      .then(([uploads, recs]) => {
        const up = Array.isArray(uploads)
          ? uploads.find((u: UploadInfo) => u.id === Number(uploadId))
          : null;
        setUpload(up || null);
        setRecords(Array.isArray(recs) ? recs : []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [uploadId]);

  const handleEdit = (recordId: number, field: string, value: string) => {
    setEdits((prev: EditMap) => ({
      ...prev,
      [recordId]: { ...prev[recordId], [field]: value },
    }));
  };

  const handleSave = async (recordId: number) => {
    const patch = edits[recordId];
    if (!patch || Object.keys(patch).length === 0) return;
    setSaving((prev: BoolMap) => ({ ...prev, [recordId]: true }));
    try {
      const res = await fetch(`${API}/records/${recordId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const updated = await res.json();
      setRecords((prev: ExtractedRecord[]) =>
        prev.map((r) => (r.id === recordId ? updated : r))
      );
      setEdits((prev: EditMap) => {
        const copy = { ...prev };
        delete copy[recordId];
        return copy;
      });
      showToast("Row saved & re-validated ✓");
    } catch {
      showToast("Save failed — check backend");
    } finally {
      setSaving((prev: BoolMap) => ({ ...prev, [recordId]: false }));
    }
  };

  const handleApprove = async (recordId: number) => {
    const rec = records.find((r) => r.id === recordId);
    if (!rec) return;
    setApproving((prev: BoolMap) => ({ ...prev, [recordId]: true }));
    try {
      const endpoint = rec.is_reviewed
        ? `${API}/records/${recordId}/unapprove`
        : `${API}/records/${recordId}/approve`;
      const res = await fetch(endpoint, { method: "POST" });
      const updated = await res.json();
      setRecords((prev: ExtractedRecord[]) =>
        prev.map((r) => (r.id === recordId ? updated : r))
      );
      showToast(updated.is_reviewed ? "Row approved ✓" : "Approval reverted");
    } catch {
      showToast("Action failed");
    } finally {
      setApproving((prev: BoolMap) => ({ ...prev, [recordId]: false }));
    }
  };

  const handleSaveAll = async () => {
    const ids = Object.keys(edits).map(Number);
    await Promise.all(ids.map(handleSave));
  };

  const totalErrors = records.filter((r) => r.has_errors).length;
  const totalApproved = records.filter((r) => r.is_reviewed).length;
  const imageUrl = upload
    ? `${API}/files/${upload.file_path.split(/[\\\/]/).pop()}`
    : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <Loader2
          size={32}
          className="animate-spin-slow"
          style={{ color: "var(--accent)" }}
        />
      </div>
    );
  }

  return (
    <div className="page-wrapper animate-fade-in-up">
      {/* Toast */}
      {toast && (
        <div
          className="animate-slide-up"
          style={{
            position: "fixed", bottom: 24, right: 24, zIndex: 50,
            background: "var(--accent)", color: "white",
            padding: "12px 20px", borderRadius: 12,
            fontSize: 13, fontWeight: 600,
            boxShadow: "0 8px 24px rgba(99,102,241,0.35)"
          }}
        >
          {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 28 }}>
        <div>
          <h1 className="gradient-text" style={{ fontSize: "1.875rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Review Extracted Records
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 4 }}>
            {upload?.original_filename} — {records.length} records &nbsp;·&nbsp;
            <span style={{ color: totalErrors > 0 ? "#f87171" : "#10b981" }}>{totalErrors} errors</span>
            &nbsp;·&nbsp;
            <span style={{ color: "var(--accent-light)" }}>{totalApproved}/{records.length} approved</span>
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {imageUrl && (
            <button
              onClick={() => setShowImage((s) => !s)}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "9px 16px", borderRadius: 10, fontSize: 13, fontWeight: 600,
                background: "var(--bg-card)", border: "1px solid var(--border)",
                color: "var(--text-secondary)", cursor: "pointer"
              }}
            >
              <Eye size={14} /> {showImage ? "Hide" : "Show"} Image
            </button>
          )}
          {Object.keys(edits).length > 0 && (
            <button
              onClick={handleSaveAll}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "9px 16px", borderRadius: 10, fontSize: 13, fontWeight: 600,
                background: "var(--accent)", border: "none", color: "white", cursor: "pointer"
              }}
            >
              <Save size={14} /> Save All Changes
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: 16 }}>
        {/* Scrollable Table */}
        <div className="flex-1 overflow-x-auto rounded-2xl" style={{ border: "1px solid var(--border)" }}>
          <table className="w-full text-sm" style={{ minWidth: 900 }}>
            <thead>
              <tr
                style={{
                  background: "var(--bg-card)",
                  borderBottom: "2px solid var(--border)",
                }}
              >
                <th
                  className="text-left px-3 py-3 text-xs font-semibold"
                  style={{ color: "var(--text-muted)", minWidth: 50 }}
                >
                  Row
                </th>
                {FIELDS.map(({ key, label }) => (
                  <th
                    key={key}
                    className="text-left px-3 py-3 text-xs font-semibold"
                    style={{ color: "var(--text-muted)", minWidth: 110 }}
                  >
                    {label}
                  </th>
                ))}
                <th
                  className="text-left px-3 py-3 text-xs font-semibold"
                  style={{ color: "var(--text-muted)", minWidth: 90 }}
                >
                  Conf.
                </th>
                <th
                  className="text-left px-3 py-3 text-xs font-semibold"
                  style={{ color: "var(--text-muted)", minWidth: 90 }}
                >
                  Status
                </th>
                <th
                  className="px-3 py-3 text-xs font-semibold"
                  style={{ color: "var(--text-muted)", minWidth: 140 }}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => {
                const rowEdits = edits[rec.id] || {};
                const isDirty = Object.keys(rowEdits).length > 0;
                const isSaving = saving[rec.id];
                const isApproving = approving[rec.id];
                const rowErrors = rec.validation_errors || [];
                const rowHasError = rec.has_errors;
                const rowHasWarn = rec.has_warnings;

                const rowBg = rec.is_reviewed
                  ? "rgba(16,185,129,0.04)"
                  : rowHasError
                  ? "rgba(239,68,68,0.04)"
                  : "transparent";

                return (
                  <tr
                    key={rec.id}
                    style={{
                      borderBottom: "1px solid var(--border-light)",
                      background: rowBg,
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.background =
                        rec.is_reviewed
                          ? "rgba(16,185,129,0.07)"
                          : "var(--bg-card-hover)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.background = rowBg;
                    }}
                  >
                    {/* Row number */}
                    <td
                      className="px-3 py-2 font-mono text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      #{rec.row_number}
                    </td>

                    {/* Editable fields */}
                    {FIELDS.map(({ key }) => {
                      const currentVal =
                        rowEdits[key as keyof typeof rowEdits] !== undefined
                          ? String(rowEdits[key as keyof typeof rowEdits] || "")
                          : String(rec[key as FieldKey] || "");
                      const conf = rec.confidence_scores?.[key];
                      const fieldErrors = rowErrors.filter(
                        (e) => e.field === key
                      );
                      const fieldHasErr = fieldErrors.some(
                        (e) => e.severity === "error"
                      );
                      const fieldHasWarn = fieldErrors.some(
                        (e) => e.severity === "warning"
                      );

                      return (
                        <td key={key} className="px-2 py-2">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1">
                              <input
                                value={currentVal}
                                onChange={(e) =>
                                  handleEdit(rec.id, key, e.target.value)
                                }
                                className="w-full px-2 py-1 rounded-lg text-xs font-mono outline-none transition-all"
                                style={{
                                  background: "var(--bg-card-hover)",
                                  border: `1px solid ${
                                    fieldHasErr
                                      ? "rgba(239,68,68,0.5)"
                                      : fieldHasWarn
                                      ? "rgba(245,158,11,0.4)"
                                      : "var(--border-light)"
                                  }`,
                                  color: "var(--text-primary)",
                                  minWidth: 80,
                                }}
                                disabled={rec.is_reviewed}
                              />
                              {conf !== undefined && (
                                <ConfidenceBadge
                                  score={conf}
                                  showScore={false}
                                />
                              )}
                            </div>
                            {fieldErrors.length > 0 && !rec.is_reviewed && (
                              <ValidationAlert errors={fieldErrors} />
                            )}
                          </div>
                        </td>
                      );
                    })}

                    {/* Avg confidence */}
                    <td className="px-3 py-2">
                      <ConfidenceBadge score={rec.avg_confidence} />
                    </td>

                    {/* Status */}
                    <td className="px-3 py-2">
                      {rec.is_reviewed ? (
                        <span
                          className="badge"
                          style={{
                            background: "rgba(16,185,129,0.12)",
                            color: "#10b981",
                          }}
                        >
                          <CheckCircle size={10} /> Approved
                        </span>
                      ) : rowHasError ? (
                        <span
                          className="badge"
                          style={{
                            background: "rgba(239,68,68,0.12)",
                            color: "#f87171",
                          }}
                        >
                          <XCircle size={10} /> Error
                        </span>
                      ) : rowHasWarn ? (
                        <span
                          className="badge"
                          style={{
                            background: "rgba(245,158,11,0.12)",
                            color: "#fbbf24",
                          }}
                        >
                          <AlertTriangle size={10} /> Warning
                        </span>
                      ) : (
                        <span
                          className="badge"
                          style={{
                            background: "rgba(16,185,129,0.12)",
                            color: "#10b981",
                          }}
                        >
                          ✓ Valid
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        {isDirty && !rec.is_reviewed && (
                          <button
                            onClick={() => handleSave(rec.id)}
                            disabled={isSaving}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                            style={{
                              background: "var(--accent)",
                              color: "white",
                            }}
                          >
                            {isSaving ? (
                              <Loader2
                                size={11}
                                className="animate-spin-slow"
                              />
                            ) : (
                              <Save size={11} />
                            )}
                            Save
                          </button>
                        )}
                        <button
                          onClick={() => handleApprove(rec.id)}
                          disabled={isApproving}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                          style={{
                            background: rec.is_reviewed
                              ? "rgba(239,68,68,0.12)"
                              : "rgba(16,185,129,0.12)",
                            color: rec.is_reviewed ? "#f87171" : "#10b981",
                            border: `1px solid ${
                              rec.is_reviewed
                                ? "rgba(239,68,68,0.2)"
                                : "rgba(16,185,129,0.2)"
                            }`,
                          }}
                        >
                          {isApproving ? (
                            <Loader2 size={11} className="animate-spin-slow" />
                          ) : rec.is_reviewed ? (
                            <XCircle size={11} />
                          ) : (
                            <CheckCircle size={11} />
                          )}
                          {rec.is_reviewed ? "Revoke" : "Approve"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {records.length === 0 && (
            <div
              className="text-center py-16"
              style={{ color: "var(--text-muted)" }}
            >
              No records found for this upload.
            </div>
          )}
        </div>

        {/* Sticky image panel */}
        {showImage && imageUrl && (
          <div
            className="hidden lg:flex flex-col rounded-2xl overflow-hidden"
            style={{
              width: 280,
              minWidth: 280,
              maxHeight: "calc(100vh - 120px)",
              position: "sticky",
              top: 76,
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
            }}
          >
            <div
              className="px-4 py-3 text-xs font-semibold flex-shrink-0"
              style={{
                color: "var(--text-secondary)",
                borderBottom: "1px solid var(--border)",
              }}
            >
              Original Document
            </div>
            <div className="overflow-y-auto flex-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Original document"
                className="w-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
