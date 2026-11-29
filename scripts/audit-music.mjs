// 공식 음악 재생목록 및 제목 탐색에서 놓친 공개 영상을 재검사한다.
import { readFile, writeFile } from 'node:fs/promises';
const seed = JSON.parse(await readFile('src/musicCatalog.json', 'utf8'));
const uploads = JSON.parse(await readFile('/tmp/opencode/music-uploads-audit.json', 'utf8'));
const known = new Set(seed.tracks.map(t => t.id));
const key = process.env.YOUTUBE_API_KEY;
async function yt(resource, params) {
  const u = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  for (const [k, v] of Object.entries({ ...params, key })) u.searchParams.set(k, v);
  const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`공개 음악 재검토 응답 실패: ${resource} ${r.status}`);
  return r.json();
}
const candidates = new Map(); const playlists = [];
for (const c of seed.channels) {
  let pageToken = '';
  do {
    const data = await yt('playlists', { channelId: c.id, part: 'snippet,contentDetails', maxResults: '50', ...(pageToken ? { pageToken } : {}) });
    for (const p of data.items) {
      const title = p.snippet.title;
      if (!/cover|original|music|음악|커버|오리지널|단체곡|음반|앨범|불러보았|불러봤/i.test(title) || /shorts|쇼츠|클립|노래방|방송|다시보기|asmr|playlist|플레이리스트/i.test(title)) continue;
      playlists.push({ id: p.id, title, channel: c.name, count: p.contentDetails.itemCount });
      let token = '';
      do {
        const entries = await yt('playlistItems', { playlistId: p.id, part: 'snippet,contentDetails', maxResults: '50', ...(token ? { pageToken: token } : {}) });
        for (const item of entries.items) {
          const id = item.contentDetails.videoId;
          // 외부 원곡/타 가수 음악 추천 재생목록은 수록하지 않는다.
          if (known.has(id) || !seed.channels.some(ch => ch.id === item.snippet.videoOwnerChannelId)) continue;
          candidates.set(id, { id, title: item.snippet.title, memberId: c.memberId, playlist: p.id, playlistTitle: title });
        }
        token = entries.nextPageToken || '';
      } while (token);
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);
}
for (const u of uploads) if (!known.has(u.id) && /original|오리지널|불러보았다|불러봤|불러보았|커버|cover|歌ってみた/i.test(u.title) && !/shorts|쇼츠|티저|teaser|비하인드|behind|trailer|reaction|챌린지|challenge|하이라이트|1시간|playlist/i.test(u.title)) candidates.set(u.id, { ...candidates.get(u.id), ...u });
const ids = [...candidates.keys()]; const rows = [];
for (let i = 0; i < ids.length; i += 50) {
  const data = await yt('videos', { id: ids.slice(i, i + 50).join(','), part: 'snippet,status,contentDetails' });
  for (const v of data.items) {
    const m = v.contentDetails.duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
    const seconds = m ? +(m[1] || 0) * 3600 + +(m[2] || 0) * 60 + +(m[3] || 0) : 0;
    if (seconds < 60 || seconds > 1800 || v.status.privacyStatus !== 'public' || v.snippet.liveBroadcastContent !== 'none' || /shorts|쇼츠|티저|teaser|트레일러|trailer|비하인드|노래방|하이라이트|ASMR/i.test(v.snippet.title)) continue;
    const c = seed.channels.find(ch => ch.id === v.snippet.channelId); if (!c) continue;
    rows.push({ ...candidates.get(v.id), seconds, title: v.snippet.title, channel: c.name, channelId: c.id, publishedAt: Date.parse(v.snippet.publishedAt), embeddable: !!v.status.embeddable, description: v.snippet.description });
  }
}
await writeFile('/tmp/opencode/music-playlists-audit.json', JSON.stringify({ checkedAt: Date.now(), playlists, candidates: rows }, null, 2));
console.log(JSON.stringify({ playlists: playlists.length, candidates: rows.length }));
for (const r of rows) console.log(`${r.id} | ${r.channel} | ${r.seconds}초 | ${r.title} | ${r.playlistTitle ?? '업로드 제목'}`);
