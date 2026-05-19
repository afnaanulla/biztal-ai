"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { UploadCloud, FileImage, FileText, X, Loader2, CheckCircle, AlertCircle, Zap } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"idle" | "uploading" | "extracting" | "done">("idle");

  const onDrop = useCallback((accepted: File[]) => {
    const f = accepted[0];
    if (!f) return;
    setFile(f);
    setError("");
    setPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"], "application/pdf": [".pdf"] },
    maxFiles: 1,
    disabled: uploading,
  });

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError("");
    setStep("uploading");
    const form = new FormData();
    form.append("file", file);
    try {
      setStep("extracting");
      const res = await fetch(`${API}/uploads`, { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || `Server error: ${res.status}`);
      }
      const data = await res.json();
      setStep("done");
      setTimeout(() => router.push(`/review/${data.id}`), 600);
    } catch (e: any) {
      setError(e.message || "Upload failed");
      setStep("idle");
    } finally {
      setUploading(false);
    }
  };

  const removeFile = () => { setFile(null); setPreview(null); setError(""); setStep("idle"); };

  const StepLabel = () => {
    if (step === "uploading") return <span>Uploading file…</span>;
    if (step === "extracting") return (
      <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <Zap size={14} className="animate-spin-slow" /> Groq Vision AI extracting data…
      </span>
    );
    if (step === "done") return (
      <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#4ade80" }}>
        <CheckCircle size={14} /> Done! Redirecting…
      </span>
    );
    return null;
  };

  return (
    <div className="page-wrapper animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <h1 className="gradient-text">Upload Document</h1>
        <p>Upload a handwritten manufacturing sheet — AI will extract all records automatically.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28, alignItems: "start" }}
        className="upload-grid">
        {/* Left — Drop + Controls */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Drop Zone */}
          <div
            {...getRootProps()}
            style={{
              border: `2px dashed ${isDragActive ? "var(--accent)" : "var(--border)"}`,
              borderRadius: 16, background: isDragActive ? "var(--accent-glow)" : "var(--bg-card)",
              padding: "52px 32px", textAlign: "center", cursor: uploading ? "not-allowed" : "pointer",
              transition: "all 0.2s",
            }}
          >
            <input {...getInputProps()} id="file-upload" />
            <UploadCloud
              size={52}
              style={{ margin: "0 auto 18px", color: isDragActive ? "var(--accent-light)" : "var(--text-muted)" }}
            />
            <p style={{ fontWeight: 700, fontSize: 16, color: "var(--text-primary)", marginBottom: 8 }}>
              {isDragActive ? "Drop it here!" : "Drag & drop your file here"}
            </p>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 20 }}>
              or click to browse — JPG, PNG, WEBP, PDF accepted
            </p>
            <span style={{
              display: "inline-block", padding: "9px 20px", borderRadius: 10,
              background: "var(--accent-glow)", color: "var(--accent-light)",
              border: "1px solid rgba(99,102,241,0.3)", fontSize: 13, fontWeight: 600,
            }}>
              Choose File
            </span>
          </div>

          {/* Selected file info */}
          {file && (
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "14px 18px", borderRadius: 12,
              background: "var(--bg-card)", border: "1px solid var(--border)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {file.type === "application/pdf"
                  ? <FileText size={20} color="var(--accent-light)" />
                  : <FileImage size={20} color="var(--accent-light)" />}
                <div>
                  <p style={{
                    fontSize: 13, fontWeight: 600, color: "var(--text-primary)",
                    maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                  }}>
                    {file.name}
                  </p>
                  <p style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {(file.size / 1024).toFixed(0)} KB
                  </p>
                </div>
              </div>
              <button onClick={removeFile} disabled={uploading}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                <X size={16} style={{ color: "var(--text-muted)" }} />
              </button>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{
              display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 16px",
              borderRadius: 12, background: "rgba(239,68,68,0.07)",
              border: "1px solid rgba(239,68,68,0.2)", color: "#f87171", fontSize: 13
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              {error}
            </div>
          )}

          {/* Upload Button */}
          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              padding: "14px 24px", borderRadius: 12, fontWeight: 700, fontSize: 14,
              border: "none", cursor: !file || uploading ? "not-allowed" : "pointer",
              background: !file || uploading
                ? "var(--bg-card-hover)"
                : "linear-gradient(135deg, #6366f1, #818cf8)",
              color: !file || uploading ? "var(--text-muted)" : "white",
              transition: "all 0.2s",
            }}
          >
            {uploading ? (
              <><Loader2 size={16} className="animate-spin-slow" /><StepLabel /></>
            ) : (
              <><Zap size={16} /> Extract with AI</>
            )}
          </button>
        </div>

        {/* Right — Preview */}
        <div style={{
          borderRadius: 16, overflow: "hidden",
          background: "var(--bg-card)", border: "1px solid var(--border)",
          minHeight: 340, display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Preview" style={{ maxWidth: "100%", maxHeight: 420, objectFit: "contain", borderRadius: 12 }} />
          ) : file?.type === "application/pdf" ? (
            <div style={{ textAlign: "center", color: "var(--text-muted)" }}>
              <FileText size={48} style={{ margin: "0 auto 12px" }} />
              <p style={{ fontSize: 13 }}>PDF selected — preview not available</p>
            </div>
          ) : (
            <div style={{ textAlign: "center", color: "var(--text-muted)" }}>
              <UploadCloud size={48} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p style={{ fontSize: 13 }}>Image preview will appear here</p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .upload-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
