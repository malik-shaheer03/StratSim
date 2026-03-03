"use client";

/* ──────────────────────────────────────────────────────────
 *  ProtectedRoute — Redirect unauthenticated users to login.
 *
 *  Wraps any page/layout. Shows a loading spinner while
 *  Firebase Auth resolves, then either renders children
 *  or redirects to /login.
 * ────────────────────────────────────────────────────────── */

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  // Loading state — centered spinner
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-500/20 border-t-cyan-400" />
          <p className="text-sm text-white/40">Authenticating...</p>
        </div>
      </div>
    );
  }

  // Not authenticated — don't render children (redirect in progress)
  if (!user) {
    return null;
  }

  return <>{children}</>;
}
