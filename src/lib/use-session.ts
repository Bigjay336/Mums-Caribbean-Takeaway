"use client";

import { useEffect, useState } from "react";

export type SessionUser =
  | { type: "customer"; id: string; name: string; email: string; pointsBalance: number }
  | { type: "admin"; id: string; name: string; email: string }
  | null;

export function useSession() {
  const [user, setUser] = useState<SessionUser>(null);
  const [loading, setLoading] = useState(true);

  const refresh = () => {
    setLoading(true);
    fetch("/api/auth/me")
      .then((r) => r.json() as Promise<{ user: SessionUser }>)
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch-on-mount
  useEffect(refresh, []);

  return { user, loading, refresh };
}
