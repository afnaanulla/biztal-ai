"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  History,
  Zap,
  Menu,
  X,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "Upload", icon: Upload },
  { href: "/history", label: "History", icon: History },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <nav
        className="fixed top-0 left-0 right-0 z-50"
        style={{
          background: "rgba(10,10,15,0.88)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div
          className="flex items-center justify-between max-w-7xl mx-auto px-6"
          style={{ height: 64 }}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div
              className="flex items-center justify-center rounded-xl"
              style={{
                width: 34,
                height: 34,
                background: "linear-gradient(135deg, #6366f1, #818cf8)",
                boxShadow: "0 4px 12px rgba(99,102,241,0.4)",
              }}
            >
              <Zap size={16} color="white" fill="white" />
            </div>
            <span
              className="font-bold text-base tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              BiztelAI{" "}
              <span className="gradient-text">Workflow</span>
            </span>
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200"
                  style={{
                    color: active ? "var(--accent-light)" : "var(--text-secondary)",
                    background: active ? "rgba(99,102,241,0.12)" : "transparent",
                    border: active
                      ? "1px solid rgba(99,102,241,0.3)"
                      : "1px solid transparent",
                  }}
                >
                  <Icon size={15} />
                  {label}
                </Link>
              );
            })}
          </div>

          {/* Mobile Hamburger */}
          <button
            className="md:hidden flex items-center justify-center p-2 rounded-lg transition-colors"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            style={{
              color: "var(--text-secondary)",
              background: mobileOpen ? "var(--bg-card)" : "transparent",
              border: "1px solid " + (mobileOpen ? "var(--border)" : "transparent"),
            }}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div
            className="md:hidden px-4 pb-4 flex flex-col gap-1 animate-fade-in"
            style={{ borderTop: "1px solid var(--border-light)" }}
          >
            {NAV_LINKS.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all"
                  style={{
                    color: active ? "var(--accent-light)" : "var(--text-secondary)",
                    background: active ? "rgba(99,102,241,0.1)" : "transparent",
                    border: active
                      ? "1px solid rgba(99,102,241,0.25)"
                      : "1px solid transparent",
                  }}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              );
            })}
          </div>
        )}
      </nav>
    </>
  );
}
