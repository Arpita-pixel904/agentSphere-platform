import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgentSphere | Multi-Tenant AI Agent & Workflow Automation Platform",
  description: "Enterprise AI SaaS control plane for multi-tenant agents, knowledge bases, and bounded workflows.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}