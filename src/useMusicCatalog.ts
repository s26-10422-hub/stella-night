import { useEffect, useState } from 'react';
import type { MusicSnapshot } from './musicCatalogTypes';

export function useMusicCatalog() {
  const [snapshot, setSnapshot] = useState<MusicSnapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [request, setRequest] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let active = true; let pending = false;
    const controller = new AbortController();
    const load = async () => {
      if (pending || !active) return;
      if (document.hidden) { timer = setTimeout(load, 15_000); return; }
      pending = true;
      let wait = 60_000;
      try {
        const response = await fetch('/api/music', { signal: controller.signal });
        if (!response.ok) throw new Error('music_unavailable');
        const next: MusicSnapshot = await response.json();
        if (active) { setSnapshot(next); setFailed(false); }
        wait = Math.max(1000, next.refreshAfter);
      } catch { if (active) setFailed(true); }
      finally { pending = false; if (active) timer = setTimeout(load, wait); }
    };
    const visible = () => { if (!document.hidden) { clearTimeout(timer); void load(); } };
    void load(); document.addEventListener('visibilitychange', visible);
    return () => { active = false; clearTimeout(timer); controller.abort(); document.removeEventListener('visibilitychange', visible); };
  }, [request]);
  return { snapshot, failed, retry: () => setRequest(n => n + 1) };
}
