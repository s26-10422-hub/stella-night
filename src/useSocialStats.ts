import { useCallback, useEffect, useRef, useState } from "react";
import { refreshInterval, type SocialResponse } from "./social";

export function useSocialStats(active: boolean) {
  const [data, setData] = useState<SocialResponse>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const lastAttempt = useRef(0);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    const abort = new AbortController();
    inFlight.current = true;
    lastAttempt.current = Date.now();
    setLoading(true);
    const timeout = window.setTimeout(() => abort.abort(), 40_000);
    try {
      const response = await fetch("/api/social-stats", { signal: abort.signal });
      if (!response.ok) throw new Error("수치를 불러오지 못했어요");
      const next: SocialResponse = await response.json();
      if (!Array.isArray(next.stats) || !next.services) throw new Error("수치를 확인하지 못했어요");
      setData(next); setFailed(false);
    } catch { setFailed(true); }
    finally { clearTimeout(timeout); inFlight.current = false; setLoading(false); }
  }, []);
  useEffect(() => {
    if (!active) return;
    const check = () => { if (!document.hidden && Date.now() - lastAttempt.current >= refreshInterval) void refresh(); };
    check();
    const timer = window.setInterval(check, 1000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", check); };
  }, [active, refresh]);
  return { data, loading, failed, refresh };
}
