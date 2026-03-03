"use client";

import { useState, useCallback } from "react";
import Navbar from "@/components/layout/Navbar";
import Sidebar from "@/components/layout/Sidebar";
import PageTransition from "@/components/ui/PageTransition";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { ToastProvider } from "@/components/ui/Toast";
import { GameProvider } from "@/lib/gameContext";

/* ═══════════════════════════════════════════════════════════
   DASHBOARD SHELL
   Combines Sidebar + Navbar + Main content into a single
   layout wrapper with shared collapse state.
   Wraps all children in GameProvider for quarterly state.
   ═══════════════════════════════════════════════════════════ */

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  const handleToggle = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, []);

  return (
    <ProtectedRoute>
      <ToastProvider>
        <GameProvider>
          <div
            className="dashboard-shell"
            data-sidebar-collapsed={collapsed ? "true" : "false"}
            style={{ "--sidebar-width": collapsed ? "72px" : "256px" } as React.CSSProperties}
          >
            <Sidebar collapsed={collapsed} onToggle={handleToggle} />
            <Navbar sidebarCollapsed={collapsed} />

            <main
              className={`dashboard-main min-h-screen pt-16 ${
                collapsed ? "lg:pl-[72px]" : "lg:pl-64"
              }`}
            >
              <div className="mx-auto max-w-7xl px-5 py-8 sm:px-6 lg:px-8">
                <PageTransition>{children}</PageTransition>
              </div>
            </main>
          </div>
        </GameProvider>
      </ToastProvider>
    </ProtectedRoute>
  );
}
