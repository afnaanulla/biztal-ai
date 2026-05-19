"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, FileImage, FileText, CheckCircle, XCircle, Clock, ExternalLink, UploadCloud } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Upload {
  id: number;
  original_filename: string;
  filename: string;
  file_type: string;
  status: string;
  total_records: number;
  uploaded_at: string;
  error_message?: string;
}

const StatusBadge = ({ status }: { status: string }) => {
  if (status === "done") return (
    <span className="badge" style={{ background: "rgba(16,185,129,0.12)", color: "#10b981" }}>
      <CheckCircle size={10} /> Done
    </span>
  );
  if (status === "processing") return (
    <span className="badge" style={{ background: "rgba(99,102,241,0.12)", color: "#818cf8" }}>
      <Clock size={10} /> Processing
    </span>
  );
  return (
    <span className="badge" style={{ background: "rgba(239,68,68,0.12)", color: "#f87171" }}>
      <XCircle size={10} /> Error
    </span>
  );
};

export default function HistoryPage() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(`${API}/uploads`)
      .then((r) => r.json())
      .then((data) => setUploads(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = uploads.filter(
    (u) =>
      u.original_filename.toLowerCase().includes(search.toLowerCase()) ||
      (u.uploaded_at || "").includes(search)
  );

  const fmt = (iso: string) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      });
    } catch { return iso; }
  };

  return (
    <div className="page-wrapper animate-fade-in-up">
      {/* Header */}
      <div className="page-header" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 className="gradient-text">Upload History</h1>
          <p>{uploads.length} document{uploads.length !== 1 ? "s" : ""} processed</p>
        </div>
        <Link href="/upload" style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "var(--accent)", color: "white",
          padding: "10px 20px", borderRadius: 12, fontSize: 14, fontWeight: 600,
          textDecoration: "none", whiteSpace: "nowrap",
        }}>
          <UploadCloud size={15} /> New Upload
        </Link>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 24 }}>
        <Search size={15} style={{
          position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
          color: "var(--text-muted)"
        }} />
        <input
          id="history-search"
          type="text"
          placeholder="Search by filename or date…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%", paddingLeft: 42, paddingRight: 16, paddingTop: 11, paddingBottom: 11,
            background: "var(--bg-card)", border: "1px solid var(--border)",
            borderRadius: 12, color: "var(--text-primary)", fontSize: 14, outline: "none",
          }}
        />
      </div>

      {loading ? (
        <div className="text-center" style={{ padding: "80px 0", color: "var(--text-muted)" }}>
          <div className="animate-spin-slow" style={{
            width: 40, height: 40, borderRadius: "50%", margin: "0 auto 16px",
            border: "3px solid var(--border)", borderTopColor: "var(--accent)"
          }} />
          Loading uploads…
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center" style={{
          padding: "80px 32px", border: "2px dashed var(--border)",
          borderRadius: 20, color: "var(--text-muted)"
        }}>
          {search ? (
            <>
              <Search size={40} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p>No uploads match &ldquo;{search}&rdquo;</p>
            </>
          ) : (
            <>
              <UploadCloud size={40} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p style={{ marginBottom: 8 }}>No uploads yet.</p>
              <Link href="/upload" style={{ color: "var(--accent-light)", fontSize: 14, fontWeight: 500 }}>
                Upload your first document →
              </Link>
            </>
          )}
        </div>
      ) : (
        <div style={{ border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "var(--bg-card)", borderBottom: "1px solid var(--border)" }}>
                  {["File", "Type", "Records", "Uploaded At", "Status", "Action"].map((h) => (
                    <th key={h} style={{
                      textAlign: "left", padding: "14px 20px",
                      fontSize: 11, fontWeight: 700, letterSpacing: "0.06em",
                      textTransform: "uppercase", color: "var(--text-muted)",
                      whiteSpace: "nowrap"
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((up, i) => (
                  <tr
                    key={up.id}
                    style={{
                      borderBottom: i < filtered.length - 1 ? "1px solid var(--border-light)" : "none",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--bg-card-hover)")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
                  >
                    {/* File */}
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        {up.file_type === "pdf"
                          ? <FileText size={20} color="var(--accent-light)" />
                          : <FileImage size={20} color="var(--accent-light)" />}
                        <div>
                          <p style={{
                            fontWeight: 600, color: "var(--text-primary)",
                            maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                          }} title={up.original_filename}>
                            {up.original_filename}
                          </p>
                          <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>ID #{up.id}</p>
                        </div>
                      </div>
                    </td>
                    {/* Type */}
                    <td style={{ padding: "16px 20px", textTransform: "uppercase", fontWeight: 700, fontSize: 11, color: "var(--text-muted)" }}>
                      {up.file_type}
                    </td>
                    {/* Records */}
                    <td style={{ padding: "16px 20px", fontWeight: 700, color: "var(--text-primary)" }}>
                      {up.total_records}
                    </td>
                    {/* Date */}
                    <td style={{ padding: "16px 20px", fontSize: 12, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                      {fmt(up.uploaded_at)}
                    </td>
                    {/* Status */}
                    <td style={{ padding: "16px 20px" }}>
                      <StatusBadge status={up.status} />
                      {up.error_message && (
                        <p style={{
                          fontSize: 11, marginTop: 4, color: "#f87171",
                          maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                        }} title={up.error_message}>
                          {up.error_message}
                        </p>
                      )}
                    </td>
                    {/* Action */}
                    <td style={{ padding: "16px 20px" }}>
                      {up.status === "done" && (
                        <Link href={`/review/${up.id}`} style={{
                          display: "inline-flex", alignItems: "center", gap: 6,
                          fontSize: 12, fontWeight: 600, padding: "7px 14px", borderRadius: 8,
                          color: "var(--accent-light)", background: "var(--accent-glow)",
                          border: "1px solid rgba(99,102,241,0.2)", textDecoration: "none",
                          whiteSpace: "nowrap",
                        }}>
                          <ExternalLink size={12} /> Review
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
