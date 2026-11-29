// 확인한 예외 목록의 공개 상태를 다시 검증해 생성된 전체곡 목록에 병합한다.
import { readFile, writeFile } from 'node:fs/promises';
const seed = JSON.parse(await readFile('src/musicCatalog.json', 'utf8'));
const additions = JSON.parse(await readFile('src/musicSupplement.json', 'utf8'));
const key = process.env.YOUTUBE_API_KEY;
if (!key) throw new Error('유튜브 연결 필요');
const url = new URL('https://www.googleapis.com/youtube/v3/videos');
for (const [k, v] of Object.entries({ key, part: 'snippet,status,contentDetails,liveStreamingDetails', id: additions.map(t => t.id).join(',') })) url.searchParams.set(k, v);
const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
if (!response.ok) throw new Error(`영상 확인 실패 ${response.status}`);
const { items } = await response.json();
if (items.length !== additions.length) throw new Error('추가 영상 일부 확인 불가');
const tracks = new Map(seed.tracks.map(t => [t.id, t]));
for (const item of items) {
  const t = additions.find(t => t.id === item.id);
  const owner = seed.channels.find(c => c.id === item.snippet.channelId);
  if (!owner || !t.memberIds.includes(owner.memberId) || item.status.privacyStatus !== 'public' || item.snippet.liveBroadcastContent !== 'none' || (item.liveStreamingDetails && !item.liveStreamingDetails.actualEndTime)) throw new Error(`영상 출처 재확인 필요 ${item.id}`);
  tracks.set(t.id, { ...t, artist: t.memberIds.map(id => seed.channels.find(c => c.memberId === id).name).join(' · '), youtubeTitle: item.snippet.title, unit: null, source: `https://www.youtube.com/watch?v=${t.id}`, publishedAt: Date.parse(item.snippet.publishedAt), embeddable: !!item.status.embeddable, channelId: item.snippet.channelId });
}
seed.tracks = [...tracks.values()].sort((a, b) => b.publishedAt - a.publishedAt);
seed.checkedAt = Date.now();
await writeFile('src/musicCatalog.json', JSON.stringify(seed, null, 2) + '\n');
console.log(`추가 검증 ${items.length}개 · 전체 ${tracks.size}곡`);
