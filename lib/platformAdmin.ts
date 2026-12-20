"use client";

import { useEffect, useState } from "react";
import { getAdminMe } from "@/lib/api/admin";

/** True only for platform admins. The server decides; a normal owner just gets a 403 here. */
export function useIsPlatformAdmin(): boolean {
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await getAdminMe();
        if (!cancelled) setIsAdmin(r.isPlatformAdmin);
      } catch {
        if (!cancelled) setIsAdmin(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return isAdmin;
}
