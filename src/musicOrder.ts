import type { CatalogSong } from './musicCatalogTypes';
import { musicCollections } from './music';
import { musicVideos } from './musicVideos';

export const musicOrders = [
  { value: 'date_desc', label: '날짜순 · 최신순' },
  { value: 'date_asc', label: '날짜순 · 오래된순' },
  { value: 'views', label: '조회수순 · 높은순' },
  { value: 'recommended', label: '추천순 · 팬 추천곡 우선' },
] as const;
export type MusicOrder = typeof musicOrders[number]['value'];
const ranks = new Map<string, number>();
for (const c of musicCollections) for (const t of c.tracks) for (const title of [t.title, ...(t.alternatives ?? [])]) {
  const id = musicVideos[c.id]?.[title]?.id;
  if (id && !ranks.has(id)) ranks.set(id, ranks.size);
}
export const isRecommendedSong = (id: string) => ranks.has(id);
export function validMusicOrder(value: string | null): MusicOrder {
  return musicOrders.some(o => o.value === value) ? value as MusicOrder : 'date_desc';
}
export function compareMusic(order: MusicOrder, a: CatalogSong, b: CatalogSong): number {
  const latest = b.publishedAt - a.publishedAt || a.id.localeCompare(b.id);
  if (order === 'date_asc') return a.publishedAt - b.publishedAt || a.id.localeCompare(b.id);
  if (order === 'views') return (b.views ?? -1) - (a.views ?? -1) || latest;
  if (order === 'recommended') return (ranks.get(a.id) ?? Infinity) - (ranks.get(b.id) ?? Infinity) || latest;
  return latest;
}
