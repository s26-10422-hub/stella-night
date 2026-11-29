import { accounts, providers, refreshInterval, type Provider, type SocialResponse, type SocialStat, type StatState } from "../src/social";
import type { Bindings } from "./lib";

type Cached = { member_id: number; provider: Provider; count: number | null; checked_at: number | null; attempted_at: number | null; state: StatState };
type Result = { count: number | null; state: StatState };
type YouTubeChannel = { id: string; statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean } };
const validCount = (value: unknown): number | null => {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};
async function getJson<T>(url: URL, headers?: Record<string, string>): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { headers, signal: AbortSignal.timeout(8000), redirect: "manual" }); }
  catch (error) { console.warn(JSON.stringify({ event: "social_connection_failed", service: url.hostname, kind: error instanceof Error ? error.name : "unknown", headerError: error instanceof Error && /header|ByteString/i.test(error.message) })); throw error; }
  if (!response.ok) {
    console.warn(JSON.stringify({ event: "social_upstream_rejected", service: url.hostname, status: response.status }));
    await response.body?.cancel();
    throw new Error(`upstream status ${response.status}`);
  }
  return response.json<T>();
}
function youtubeResult(channel?: YouTubeChannel): Result {
  if (channel?.statistics?.hiddenSubscriberCount) return { count: null, state: "hidden" };
  const count = validCount(channel?.statistics?.subscriberCount);
  return { count, state: count === null ? "unavailable" : "ready" };
}
async function fetchProvider(provider: Provider, env: Bindings): Promise<Map<number, Result>> {
  const entries = Object.entries(accounts).filter(([, a]) => a[provider]).map(([id, a]) => ({ id: Number(id), account: a[provider]! }));
  const result = new Map<number, Result>();
  if (provider === "youtube") {
    const urlFor = () => { const url = new URL("https://www.googleapis.com/youtube/v3/channels"); url.searchParams.set("key", env.YOUTUBE_API_KEY!); url.searchParams.set("part", "statistics"); return url; };
    const byId = entries.filter(e => !e.account.startsWith("@"));
    if (byId.length) {
      const url = urlFor(); url.searchParams.set("id", byId.map(e => e.account).join(","));
      try {
        const data = await getJson<{ items?: YouTubeChannel[] }>(url);
        for (const e of byId) result.set(e.id, youtubeResult(data.items?.find(c => c.id === e.account)));
      } catch { for (const e of byId) result.set(e.id, { count: null, state: "error" }); }
    }
    const handles = entries.filter(e => e.account.startsWith("@"));
    for (let i = 0; i < handles.length; i += 4) {
      await Promise.all(handles.slice(i, i + 4).map(async e => {
        const url = urlFor(); url.searchParams.set("forHandle", e.account);
        try { const data = await getJson<{ items?: YouTubeChannel[] }>(url); result.set(e.id, youtubeResult(data.items?.[0])); }
        catch { result.set(e.id, { count: null, state: "error" }); }
      }));
    }
  } else if (provider === "chzzk") {
    const url = new URL("https://openapi.chzzk.naver.com/open/v1/channels");
    for (const e of entries) url.searchParams.append("channelIds", e.account);
    const data = await getJson<{ content?: { data?: { channelId: string; followerCount?: number }[] } }>(url, { "Client-Id": env.CHZZK_CLIENT_ID!, "Client-Secret": env.CHZZK_CLIENT_SECRET! });
    for (const e of entries) {
      const count = validCount(data.content?.data?.find(c => c.channelId === e.account)?.followerCount);
      result.set(e.id, { count, state: count === null ? "unavailable" : "ready" });
    }
  }
  return result;
}

export async function socialSnapshot(env: Bindings): Promise<SocialResponse> {
  const services = { youtube: !!env.YOUTUBE_API_KEY, chzzk: !!(env.CHZZK_CLIENT_ID && env.CHZZK_CLIENT_SECRET) };
  await Promise.all(providers.filter(p => services[p]).map(async provider => {
    const now = Date.now();
    // 연동 정보나 조회 채널이 바뀌면 이전 조회의 대기 시간을 이어받지 않아요. 원문 키는 저장하지 않아요.
    const credentials = provider === "youtube" ? env.YOUTUBE_API_KEY! : JSON.stringify([env.CHZZK_CLIENT_ID, env.CHZZK_CLIENT_SECRET]);
    const channels = Object.entries(accounts).map(([id, account]) => [id, account[provider] ?? null]);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([credentials, channels])));
    const fingerprint = [...new Uint8Array(digest)].slice(0, 12).map(byte => byte.toString(16).padStart(2, "0")).join("");
    const refreshKey = `stats:${provider}:${fingerprint}`;
    // 공유 잠금으로 여러 방문자의 중복 호출을 막아요.
    const claim = await env.DB.prepare("INSERT INTO social_refresh (provider, next_attempt_at) VALUES (?, ?) ON CONFLICT(provider) DO UPDATE SET next_attempt_at = excluded.next_attempt_at WHERE social_refresh.next_attempt_at <= ? RETURNING provider").bind(refreshKey, now + refreshInterval, now).first();
    if (!claim) return;
    let fetched: Map<number, Result>;
    try { fetched = await fetchProvider(provider, env); }
    catch { fetched = new Map(); }
    const attemptedAt = Date.now();
    const statements = Object.entries(accounts).filter(([, a]) => a[provider]).map(([memberId]) => {
      const value = fetched.get(Number(memberId)) ?? { count: null, state: "error" as const };
      const failed = value.state === "error";
      return env.DB.prepare(`INSERT INTO social_stat (member_id, provider, count, checked_at, attempted_at, state) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(member_id, provider) DO UPDATE SET
        count = CASE WHEN ? THEN social_stat.count ELSE excluded.count END,
        checked_at = CASE WHEN ? THEN social_stat.checked_at ELSE excluded.checked_at END,
        attempted_at = excluded.attempted_at,
        state = CASE WHEN ? AND social_stat.count IS NOT NULL THEN 'stale' ELSE excluded.state END`)
        .bind(Number(memberId), provider, value.count, failed ? null : attemptedAt, attemptedAt, value.state, Number(failed), Number(failed), Number(failed));
    });
    await env.DB.batch(statements);
  }));
  const now = Date.now();
  const { results } = await env.DB.prepare("SELECT member_id, provider, count, checked_at, attempted_at, state FROM social_stat").all<Cached>();
  const cached = new Map(results.map(r => [`${r.member_id}:${r.provider}`, r]));
  const stats: SocialStat[] = Object.entries(accounts).flatMap(([id, account]) => providers.map(provider => {
    const memberId = Number(id);
    const row = cached.get(`${id}:${provider}`);
    let state: StatState = !account[provider] ? "unverified" : !services[provider] ? "missing_key" : row?.state ?? "pending";
    if (row?.count != null && (state === "missing_key" || (row.checked_at !== null && now - row.checked_at >= refreshInterval))) state = "stale";
    return { memberId, provider, count: row?.count ?? null, checkedAt: row?.checked_at ?? null, attemptedAt: row?.attempted_at ?? null, state };
  }));
  return { stats, services, refreshAfter: refreshInterval, servedAt: now };
}
