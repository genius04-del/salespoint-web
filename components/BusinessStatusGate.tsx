"use client";

import { useEffect, useState } from "react";
import { Clock, LockKeyhole } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getMyBusinessStatus, type BusinessStatus } from "@/lib/api/admin";

/**
 * Shows the owner WHY they cannot work: a full-screen notice while the
 * business waits for approval, and a banner when it is suspended (read-only).
 * Renders nothing for an active business. Mounted once inside the Sidebar.
 */
export function BusinessStatusGate() {
  const { logout } = useAuth();
  const [info, setInfo] = useState<{ status: BusinessStatus; reason: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const s = await getMyBusinessStatus();
        if (!cancelled) setInfo({ status: s.status, reason: s.reason });
      } catch {
        // Status is a nicety; never block the app if it cannot be read.
      }
    };
    void load();
    const t = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  if (!info || info.status === "ACTIVE") return null;

  if (info.status === "PENDING") {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#071A2F] p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FF6B00]/10 text-[#FF6B00]">
            <Clock size={28} />
          </span>
          <h1 className="text-xl font-bold text-[#071A2F]">Waiting for approval</h1>
          <p className="mt-2 text-sm text-gray-600">
            Your SalesPoint account has been created. LoneWolf Digital Technology Solutions will approve it shortly, and you
            can start selling as soon as it is approved.
          </p>
          <p className="mt-2 text-sm text-gray-600">Already agreed with us? Contact us to hurry it along.</p>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => window.location.reload()} className="rounded-lg bg-[#FF6B00] px-4 py-2 text-sm font-semibold text-white">
              Check again
            </button>
            <button onClick={() => void logout()} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700">
              Log out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-x-0 top-0 z-[90] flex items-center justify-center gap-2 bg-red-600 px-4 py-2 text-center text-sm font-medium text-white">
      <LockKeyhole size={16} className="shrink-0" />
      <span>
        This account is suspended{info.reason ? `: ${info.reason}` : ""}. You can view records but cannot make changes. Contact
        LoneWolf Digital Technology Solutions.
      </span>
    </div>
  );
}
