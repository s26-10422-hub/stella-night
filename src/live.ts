export type LiveEntry = { memberId: number; online: boolean; title: string | null; thumbnailUrl?: string | null; startedAt: number | null; checkedAt: number };
export type LiveResponse = { entries: LiveEntry[]; configured: boolean; scanning: boolean; failed: boolean; refreshAfter: number; servedAt: number };
export const liveRefreshInterval = 60_000;
export function liveThumbnailUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.replaceAll("{type}", "480"));
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function parseLiveDate(value: string): number | null {
  const iso = value.trim().replace(" ", "T");
  const time = Date.parse(/[zZ]$|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}+09:00`);
  return Number.isFinite(time) ? time : null;
}
export function elapsedText(startedAt: number | null, now: number): string {
  if (startedAt === null || startedAt > now) return "시작 시각 확인 중";
  const minutes = Math.floor((now - startedAt) / 60_000);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}시간 ${minutes % 60}분째 방송 중` : `${minutes}분째 방송 중`;
}
