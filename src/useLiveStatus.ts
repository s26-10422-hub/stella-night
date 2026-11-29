import { useCallback, useEffect, useRef, useState } from "react";
import { liveRefreshInterval, type LiveResponse } from "./live";

export function useLiveStatus(active: boolean) {
  const [data, setData] = useState<LiveResponse>();
  const [now, setNow] = useState(Date.now);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const lastAttempt = useRef(0);
  const nextInterval = useRef(liveRefreshInterval);
  const inFlight = useRef(false);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true; lastAttempt.current = Date.now(); setLoading(true);
    try {
      const response = await fetch("/api/live-status", { signal: AbortSignal.timeout(35_000) });
      if (!response.ok) throw new Error("방송 정보를 불러오지 못했어요");
      const next: LiveResponse = await response.json();
      if (!Array.isArray(next.entries)) throw new Error("방송 정보를 확인하지 못했어요");
      setData(next); setFailed(false); setNow(Date.now());
      nextInterval.current = Math.max(15_000, next.refreshAfter);
    } catch { setFailed(true); }
    finally { inFlight.current = false; setLoading(false); }
  }, []);
  useEffect(() => {
    if (!active) return;
    const check = () => { if (!document.hidden && Date.now() - lastAttempt.current >= nextInterval.current) void refresh(); };
    check();
    const timer = window.setInterval(check, 1000);
    const clock = window.setInterval(() => { if (!document.hidden) setNow(Date.now()); }, 10_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(timer); clearInterval(clock); document.removeEventListener("visibilitychange", check); };
  }, [active, refresh]);
  return { data, now, loading, failed, refresh };
}
export type LiveViewState = ReturnType<typeof useLiveStatus>;
