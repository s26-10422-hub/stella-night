export type CatalogTrack = {
  id: string; title: string; youtubeTitle?: string; artist: string; memberIds: number[];
  unit: string | null; kind: string; source: string; publishedAt: number;
  embeddable: boolean; channelId?: string;
};
export type CatalogSong = CatalogTrack & { views: number | null; checkedAt: number | null; state: string };
export type MusicMilestone = { videoId: string; threshold: number; firstThreshold: number; reachedAt: number; steps: number };
export type MusicSnapshot = {
  tracks: CatalogSong[]; milestones: MusicMilestone[]; servedAt: number;
  checkedAt: number | null; refreshAfter: number; working: boolean; error: boolean;
  connected: boolean; phase: string; officialPages: number; verifiedPages: number;
};
export const musicInterval = 60 * 60_000;
export const milestoneStep = 100_000;
export const recentWindow = 7 * 24 * 60 * 60_000;
// Presentation only: the stored milestones remain for duplicate protection.
export function visibleMilestones(events: MusicMilestone[], now: number): MusicMilestone[] {
  const byVideo = new Map<string, MusicMilestone>();
  for (const event of events) {
    if (!Number.isFinite(event.reachedAt) || event.reachedAt <= now - recentWindow || event.reachedAt > now) continue;
    const previous = byVideo.get(event.videoId);
    byVideo.set(event.videoId, previous ? {
      videoId: event.videoId,
      threshold: Math.max(previous.threshold, event.threshold),
      firstThreshold: Math.min(previous.firstThreshold, event.firstThreshold),
      steps: previous.steps + event.steps,
      reachedAt: Math.max(previous.reachedAt, event.reachedAt),
    } : { ...event });
  }
  return [...byVideo.values()].sort((a, b) => b.reachedAt - a.reachedAt || b.threshold - a.threshold || a.videoId.localeCompare(b.videoId));
}
export function catalogMemberIds(t: Pick<CatalogTrack, 'artist' | 'memberIds' | 'title' | 'unit'>): number[] {
  const ids = [...t.memberIds];
  const singer = t.artist.toLowerCase();
  if (/everys/.test(singer)) ids.push(1, 2);
  if (/mystic/.test(singer)) ids.push(1, 15);
  if (/universe/.test(singer)) ids.push(3, 4, 5, 6);
  if (/clich/.test(singer)) ids.push(7, 8, 9, 10);
  if (/abyss/.test(singer) || (!t.memberIds.length && /\bABYSS\b/.test(t.title))) ids.push(11, 12, 13, 14);
  return [...new Set(ids)];
}
export const recentCover = (t: Pick<CatalogTrack, 'publishedAt' | 'kind'>, now: number) => t.kind === 'cover' && t.publishedAt <= now && t.publishedAt >= now - recentWindow;
export function newMilestones(highWater: number | null, views: number): number[] {
  if (highWater === null) return [];
  const last = Math.floor(views / milestoneStep) * milestoneStep;
  const values: number[] = [];
  for (let n = highWater + milestoneStep; n <= last; n += milestoneStep) values.push(n);
  return values;
}
