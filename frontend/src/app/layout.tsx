import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "BiztelAI Workflow Automation",
  description:
    "AI-powered digitisation of handwritten manufacturing documents into structured operational records.",
  keywords: ["manufacturing", "OCR", "AI", "workflow", "digitization"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ background: "var(--bg-primary)", minHeight: "100vh" }}>
        <Navbar />
        {/* pt-[60px] matches the navbar height */}
        <main style={{ paddingTop: 64, minHeight: "100vh" }}>{children}</main>
      </body>
    </html>
  );
}
