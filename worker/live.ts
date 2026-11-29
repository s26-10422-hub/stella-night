import { accounts } from "../src/social";
import { liveRefreshInterval, liveThumbnailUrl, parseLiveDate, type LiveEntry, type LiveResponse } from "../src/live";
import type { Bindings } from "./lib";

type Scan = { cursor: string | null; entries: LiveEntry[]; startedAt: number };
type CacheRow = { payload: string; updated_at: number };
type LivePage = { code: number; content?: { data: { channelId: string; liveTitle: string; openDate: string; liveThumbnailImageUrl?: string | null }[]; page?: { next?: string | null } } };
export async function liveSnapshot(env: Bindings): Promise<LiveResponse> {
  const now = Date.now();
  const configured = !!(env.CHZZK_CLIENT_ID && env.CHZZK_CLIENT_SECRET);
  const { results } = await env.DB.prepare("SELECT key, payload, updated_at FROM live_cache").all<CacheRow & { key: string }>();
  const rows = new Map(results.map(row => [row.key, row]));
  let entries: LiveEntry[] = rows.has("snapshot") ? JSON.parse(rows.get("snapshot")!.payload) : [];
  let scan: Scan | null = rows.has("scan") ? JSON.parse(rows.get("scan")!.payload) : null;
  let failed = rows.get("error")?.payload === "true";
  if (configured) {
    const claim = await env.DB.prepare("INSERT INTO social_refresh (provider, next_attempt_at) VALUES ('live', ?) ON CONFLICT(provider) DO UPDATE SET next_attempt_at = excluded.next_attempt_at WHERE social_refresh.next_attempt_at <= ? RETURNING provider").bind(now + 45_000, now).first();
    if (claim) {
      // 오래 중단된 목록 순회는 처음부터 다시 해요. 일부 목록만 보고 방송 종료로 판단하지 않아요.
      if (!scan || now - scan.startedAt > 10 * 60_000 || scan.entries.some(entry => !("thumbnailUrl" in entry))) scan = { cursor: null, entries: [], startedAt: now };
      const working: Scan = structuredClone(scan);
      const channelIds = new Map(Object.entries(accounts).map(([id, account]) => [account.chzzk, Number(id)]));
      let complete = false;
      try {
        // 전체 목록을 나눠 읽어 한 요청의 호출 한도를 지켜요.
        for (let page = 0; page < 12; page++) {
          const url = new URL("https://openapi.chzzk.naver.com/open/v1/lives");
          url.searchParams.set("size", "20");
          if (working.cursor) url.searchParams.set("next", working.cursor);
          const response = await fetch(url, { headers: { "Client-Id": env.CHZZK_CLIENT_ID!, "Client-Secret": env.CHZZK_CLIENT_SECRET!, "Content-Type": "application/json" }, signal: AbortSignal.timeout(5000), redirect: "manual" });
          if (!response.ok) { console.warn(JSON.stringify({ event: "live_upstream_rejected", status: response.status })); await response.body?.cancel(); throw new Error("live lookup failed"); }
          const data: LivePage = await response.json();
          if (data.code !== 200 || !Array.isArray(data.content?.data)) throw new Error("invalid live response");
          const checkedAt = Date.now();
          for (const live of data.content.data) {
            const memberId = channelIds.get(live.channelId);
            if (memberId === undefined) continue;
            const entry: LiveEntry = { memberId, online: true, title: live.liveTitle, thumbnailUrl: liveThumbnailUrl(live.liveThumbnailImageUrl), startedAt: parseLiveDate(live.openDate), checkedAt };
            working.entries = [...working.entries.filter(e => e.memberId !== memberId), entry];
          }
          const next = data.content.page?.next || null;
          if (!next) { complete = true; break; }
          if (next === working.cursor) throw new Error("repeated live cursor");
          working.cursor = next;
          if (Date.now() - now > 10_000) break;
        }
        const updatedAt = Date.now();
        const put = (key: string, payload: unknown) => env.DB.prepare("INSERT INTO live_cache (key, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at").bind(key, JSON.stringify(payload), updatedAt);
        if (complete) {
          entries = Object.keys(accounts).map(id => working.entries.find(e => e.memberId === Number(id)) ?? { memberId: Number(id), online: false, title: null, startedAt: null, checkedAt: updatedAt });
          scan = null;
          await env.DB.batch([put("snapshot", entries), put("scan", null), put("error", false), env.DB.prepare("UPDATE social_refresh SET next_attempt_at = ? WHERE provider = 'live'").bind(updatedAt + liveRefreshInterval)]);
        } else {
          scan = working;
          await env.DB.batch([put("scan", scan), put("error", false), env.DB.prepare("UPDATE social_refresh SET next_attempt_at = ? WHERE provider = 'live'").bind(updatedAt + 15_000)]);
        }
        failed = false;
      } catch (error) {
        let message = error instanceof Error ? error.message : "unknown";
        for (const value of [env.CHZZK_CLIENT_ID, env.CHZZK_CLIENT_SECRET]) if (value) message = message.replaceAll(value, "[redacted]");
        console.warn(JSON.stringify({ event: "live_connection_failed", message: message.replace(/https?:\/\/\S+/g, "[url]").slice(0, 250) }));
        failed = true;
        await env.DB.prepare("INSERT INTO live_cache (key, payload, updated_at) VALUES ('error', 'true', ?) ON CONFLICT(key) DO UPDATE SET payload='true', updated_at=excluded.updated_at").bind(Date.now()).run();
      }
    }
  }
  // 목록 순회 중 발견한 방송은 먼저 보여주고, 아직 못 찾은 멤버를 오프라인으로 만들지 않아요.
  if (scan) for (const entry of scan.entries) entries = [...entries.filter(e => e.memberId !== entry.memberId), entry];
  return { entries, configured, scanning: !!scan, failed, refreshAfter: scan ? 15_000 : liveRefreshInterval, servedAt: Date.now() };
}
