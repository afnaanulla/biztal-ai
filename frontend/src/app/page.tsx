"use client";

import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  UploadCloud, FileCheck, AlertTriangle, Activity, TrendingUp, Cpu, Layers,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface DashboardStats {
  total_uploads: number;
  total_records: number;
  validated_records: number;
  failed_records: number;
  avg_confidence: number;
  shift_summary: { shift: string; count: number; total_qty: number }[];
  machine_summary: { machine_no: string; count: number; total_qty: number; avg_time: number }[];
  daily_summary: { date: string; count: number; total_qty: number }[];
  validation_error_breakdown: { rule: string; count: number }[];
}

const PIE_COLORS = ["#6366f1", "#f59e0b", "#ef4444", "#10b981", "#8b5cf6", "#06b6d4"];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--bg-card)",
      border: "1px solid var(--border)",
      borderRadius: 10,
      padding: "10px 14px",
      fontSize: 13,
      color: "var(--text-primary)",
      boxShadow: "0 4px 20px rgba(0,0,0,0.35)",
    }}>
      <p style={{ color: "var(--text-secondary)", fontWeight: 600, marginBottom: 4 }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: <strong>{typeof p.value === "number" ? p.value.toLocaleString() : p.value}</strong>
        </p>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/dashboard/stats`)
      .then((r) => r.json())
      .then(setStats)
      .catch(() => setError("Could not load dashboard data. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  const passRate = stats
    ? stats.total_records > 0 ? Math.round((stats.validated_records / stats.total_records) * 100) : 0
    : 0;

  const statCards = stats ? [
    { label: "Total Uploads",  value: stats.total_uploads,                          icon: UploadCloud,  color: "#6366f1", bg: "rgba(99,102,241,0.12)"   },
    { label: "Total Records",  value: stats.total_records,                          icon: Layers,       color: "#10b981", bg: "rgba(16,185,129,0.12)"   },
    { label: "Pass Rate",      value: `${passRate}%`,                               icon: FileCheck,    color: "#10b981", bg: "rgba(16,185,129,0.12)"   },
    { label: "Needs Review",   value: stats.failed_records,                         icon: AlertTriangle,color: "#f59e0b", bg: "rgba(245,158,11,0.12)"   },
    { label: "Avg Confidence", value: `${Math.round(stats.avg_confidence * 100)}%`, icon: Activity,     color: "#818cf8", bg: "rgba(129,140,248,0.12)"  },
  ] : [];

  if (loading) return (
    <div className="flex items-center justify-center" style={{ height: "80vh" }}>
      <div className="text-center">
        <div className="animate-spin-slow mx-auto mb-4" style={{
          width: 48, height: 48, borderRadius: "50%",
          border: "3px solid var(--border)", borderTopColor: "var(--accent)"
        }} />
        <p style={{ color: "var(--text-secondary)" }}>Loading dashboard…</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex items-center justify-center" style={{ height: "80vh" }}>
      <div className="text-center" style={{
        background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)",
        borderRadius: 16, padding: "32px 40px"
      }}>
        <AlertTriangle size={40} color="#ef4444" style={{ margin: "0 auto 12px" }} />
        <p style={{ color: "#f87171" }}>{error}</p>
      </div>
    </div>
  );

  const empty = !stats || stats.total_uploads === 0;

  return (
    <div className="page-wrapper animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <h1 className="gradient-text">Operations Dashboard</h1>
        <p>Real-time analytics from digitised manufacturing documents</p>
      </div>

      {empty ? (
        <div className="text-center" style={{
          border: "2px dashed var(--border)", borderRadius: 20,
          padding: "80px 32px", color: "var(--text-muted)"
        }}>
          <UploadCloud size={52} style={{ margin: "0 auto 16px", opacity: 0.35 }} />
          <p style={{ fontSize: 18, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 8 }}>No data yet</p>
          <p style={{ fontSize: 14, marginBottom: 20 }}>Upload a document to see analytics here.</p>
          <a href="/upload" style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            background: "var(--accent)", color: "white",
            padding: "10px 22px", borderRadius: 12, fontWeight: 600, fontSize: 14,
            textDecoration: "none"
          }}>
            <UploadCloud size={15} /> Upload your first document
          </a>
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 16,
            marginBottom: 28,
          }}>
            {statCards.map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className="stat-card">
                <div style={{
                  width: 40, height: 40, borderRadius: 10, background: bg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: 14,
                }}>
                  <Icon size={20} color={color} />
                </div>
                <p style={{ fontSize: 26, fontWeight: 800, color, letterSpacing: "-0.02em", lineHeight: 1 }}>{value}</p>
                <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6, fontWeight: 500 }}>{label}</p>
              </div>
            ))}
          </div>

          {/* Charts — Row 1: Wide line + narrow pie */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 16 }}>
            {/* Daily Production Trend */}
            <div className="chart-card">
              <div className="chart-card-title">
                <Activity size={16} color="var(--accent-light)" />
                <h2>Daily Production Trend</h2>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={stats!.daily_summary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "var(--text-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: "var(--border)", strokeWidth: 1 }} />
                  <Line type="monotone" dataKey="total_qty" name="Qty Produced"
                    stroke="#818cf8" strokeWidth={2.5}
                    dot={{ fill: "#818cf8", r: 4 }} activeDot={{ r: 6, fill: "#6366f1" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Validation Errors */}
            <div className="chart-card" style={{ display: "flex", flexDirection: "column" }}>
              <div className="chart-card-title">
                <AlertTriangle size={16} color="#f59e0b" />
                <h2>Validation Errors</h2>
              </div>
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {stats!.validation_error_breakdown.length === 0 ? (
                  <p style={{ color: "var(--text-muted)", fontSize: 14 }}>No errors 🎉</p>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={stats!.validation_error_breakdown} dataKey="count" nameKey="rule"
                        cx="50%" cy="44%" innerRadius={55} outerRadius={80} paddingAngle={4} stroke="none">
                        {stats!.validation_error_breakdown.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend verticalAlign="bottom" iconType="circle"
                        wrapperStyle={{ paddingTop: 16, fontSize: 11 }}
                        formatter={(val) => <span style={{ color: "var(--text-secondary)", fontWeight: 500 }}>{val}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Charts — Row 2: Two equal bars */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            {/* Shift-wise Qty */}
            <div className="chart-card">
              <div className="chart-card-title">
                <TrendingUp size={16} color="var(--accent-light)" />
                <h2>Shift-wise Quantity Produced</h2>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={stats!.shift_summary} barSize={44}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="shift" tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(99,102,241,0.06)" }} />
                  <Bar dataKey="total_qty" name="Qty Produced" fill="#6366f1" radius={[7, 7, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Machine-wise Count */}
            <div className="chart-card">
              <div className="chart-card-title">
                <Cpu size={16} color="var(--accent-light)" />
                <h2>Machine-wise Record Count</h2>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={stats!.machine_summary.slice(0, 8)} barSize={36}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="machine_no" tick={{ fill: "var(--text-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(16,185,129,0.06)" }} />
                  <Bar dataKey="count" name="Records" fill="#10b981" radius={[7, 7, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
