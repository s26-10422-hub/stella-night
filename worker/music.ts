import seed from '../src/musicCatalog.json';
import { musicInterval, milestoneStep, recentWindow, type CatalogTrack, type MusicSnapshot, type CatalogSong } from '../src/musicCatalogTypes';
import type { Bindings } from './lib';

type Page = { page: number; title: string; artist: string };
type Sync = {
  phase: 'official' | 'details' | 'channels' | 'stats' | 'idle'; pending: Page[];
  channel: number; pageToken: string; cutoff: number; cycleAt: number; statsAfter: string;
  checkedAt: number | null; failed: boolean; discoveryFailed: boolean; officialPages: number; verifiedPages: number; knownPages: number[];
};
type Lock = { payload: string; next_at: number; lock_until: number; token: string | null };
type Stored = { video_id: string; data: string; views: number | null; high_water: number | null; checked_at: number | null; state: string };
type YVideo = { id: string; snippet: { title: string; channelId: string; channelTitle: string; publishedAt: string; liveBroadcastContent?: string }; status: { embeddable?: boolean; privacyStatus: string }; statistics?: { viewCount?: string }; contentDetails: { duration: string }; liveStreamingDetails?: object };
const roman = ['Gangzi','Ayatsuno Yuni','Sakihane Huya','Shirayuki Hina','Neneko Mashiro','Akane Lize','Arahashi Tabi','Tenko Shibuki','Aokumo Rin','Hanako Nana','Yuzuha Riko','Shizuki Toa','Cogane Rang','Hanayo Hiyori','Tokino Mary','Airi Kanna'];
const excluded = /shorts?|쇼츠|노래방|노래뱅|歌枠|karaoke|다시보기|하이라이트|티저|teaser|preview|trailer|reaction|리액션|메이킹|making|비하인드|behind|챌린지|challenge|ASMR|1시간|한 시간|한시간|playlist|플레이리스트|노래모음|노래 모음|모아보기|노래 월드컵|작업실|녹음실/i;
const decode = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Math.min(0x10ffff, Number(n)))).trim();
async function boundedText(response: Response, max: number): Promise<string> {
  if (!response.ok || !response.body) throw new Error(`source_response_${response.status}`);
  const reader = response.body.getReader(); const parts: Uint8Array[] = []; let size = 0;
  try { while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > max) throw new Error('source_size'); parts.push(value); } }
  finally { await reader.cancel(); }
  const joined = new Uint8Array(size); let offset = 0; for (const part of parts) { joined.set(part, offset); offset += part.length; }
  return new TextDecoder().decode(joined);
}
async function source(url: string, max = 2_000_000) {
  const headers = new URL(url).hostname === 'stellive.me' ? { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (compatible; StellaMusic/1.0)' } : undefined;
  return boundedText(await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(7000) }), max);
}
async function youtube<T>(env: Bindings, resource: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  for (const [key, value] of Object.entries({ ...params, key: env.YOUTUBE_API_KEY! })) url.searchParams.set(key, value);
  return JSON.parse(await source(url.href, 1_500_000)) as T;
}
function initial(): Sync {
  return { phase: 'official', pending: [], channel: 0, pageToken: '', cutoff: seed.collectedSince, cycleAt: Date.now(), statsAfter: '', checkedAt: null, failed: false, discoveryFailed: false, officialPages: seed.officialPages, verifiedPages: seed.verifiedPages, knownPages: seed.verifiedPageIds };
}
async function batches(db: D1Database, queries: D1PreparedStatement[]) {
  for (let i = 0; i < queries.length; i += 45) await db.batch(queries.slice(i, i + 45));
}
function insert(env: Bindings, track: CatalogTrack) {
  return env.DB.prepare('INSERT INTO music_song(video_id, data) VALUES (?, ?) ON CONFLICT(video_id) DO NOTHING').bind(track.id, JSON.stringify(track));
}
async function initialize(env: Bindings) {
  const seedVersion = `seed:${seed.checkedAt}`;
  const exists = await env.DB.prepare("SELECT key FROM music_sync WHERE key=?").bind(seedVersion).first();
  if (!exists) {
    await batches(env.DB, seed.tracks.map(t => insert(env, t)));
    await env.DB.prepare("INSERT OR IGNORE INTO music_sync(key,payload) VALUES (?,'{}')").bind(seedVersion).run();
  }
  await env.DB.prepare("INSERT OR IGNORE INTO music_sync(key,payload) VALUES ('refresh',?)").bind(JSON.stringify(initial())).run();
}
function fromPage(page: Page, id: string): CatalogTrack {
  const memberIds = roman.flatMap((n, i) => page.artist.toLowerCase().includes(n.toLowerCase()) ? [i] : []);
  const artist = memberIds.length ? memberIds.map(i => seed.channels.find(c => c.memberId === i)?.name ?? roman[i]).join(' · ') : page.artist;
  return { id, title: page.title.replace(/『.*$/, '').replace(/\s*Cover\s*$/i, '').trim(), artist, memberIds, unit: /universe/i.test(page.artist) ? '2기' : /clich/i.test(page.artist) ? '3기' : /everys/i.test(page.artist) ? '1기' : null, kind: /cover/i.test(page.title) ? 'cover' : 'original', source: `https://stellive.me/music/${page.page}`, publishedAt: 0, embeddable: true };
}
export function videoMetadata(track: CatalogTrack, v: YVideo, discovery = false): CatalogTrack | null {
  const d = v.contentDetails.duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  const seconds = d ? +(d[1] || 0) * 3600 + +(d[2] || 0) * 60 + +(d[3] || 0) : 0;
  const publishedAt = Date.parse(v.snippet.publishedAt);
  if (v.status.privacyStatus !== 'public' || v.snippet.liveBroadcastContent !== 'none' || !Number.isFinite(publishedAt) || (discovery && (seconds < 60 || seconds > 1800 || excluded.test(v.snippet.title)))) return null;
  const normalized = v.snippet.title.toLowerCase().replace(/\s+/g, '');
  const mentioned = seed.channels.flatMap(c => c.memberId !== null && (normalized.includes(c.name.replace(/\s+/g, '').toLowerCase()) || normalized.includes(roman[c.memberId].replace(/\s+/g, '').toLowerCase())) ? [c.memberId] : []);
  const memberIds = [...new Set([...track.memberIds, ...mentioned])];
  const artist = memberIds.length > track.memberIds.length && memberIds.length > 1 ? memberIds.map(id => seed.channels.find(c => c.memberId === id)?.name ?? roman[id]).join(' · ') : track.artist;
  return { ...track, memberIds, artist, youtubeTitle: v.snippet.title, publishedAt, embeddable: !!v.status.embeddable, channelId: v.snippet.channelId };
}
async function verifyAndInsert(env: Bindings, tracks: CatalogTrack[]) {
  if (!tracks.length) return;
  const byId = new Map(tracks.map(t => [t.id, t]));
  const data = await youtube<{ items: YVideo[] }>(env, 'videos', { part: 'snippet,status,contentDetails,liveStreamingDetails', id: [...byId.keys()].join(',') });
  const queries = data.items.flatMap(v => { const t = byId.get(v.id); const verified = t ? videoMetadata(t, v, true) : null; return verified ? [insert(env, verified)] : []; });
  await batches(env.DB, queries);
}
async function discoverOfficial(env: Bindings, state: Sync) {
  const html = await source('https://stellive.me/music');
  const total = Number(decode(html).match(/총\s*([\d,]+)건/)?.[1]?.replaceAll(',', ''));
  const pages = [...html.matchAll(/<div class="bh_title ff-nn">\s*<a href="\/music\/(\d+)">\s*<span class="bh">(.*?)<\/span>\s*<\/a>\s*<\/div>\s*<div class="name ff-nn">(.*?)<\/div>/gs)].map(m => ({ page: +m[1], title: decode(m[2]), artist: decode(m[3]) }));
  if (!total || pages.length !== total) throw new Error('official_incomplete');
  const { results } = await env.DB.prepare('SELECT data FROM music_song').all<{ data: string }>();
  const known = new Set(results.map(r => (JSON.parse(r.data) as CatalogTrack).source));
  state.pending = pages.filter(p => !state.knownPages.includes(p.page) && !known.has(`https://stellive.me/music/${p.page}`));
  state.officialPages = total; state.verifiedPages = total - state.pending.length; state.phase = 'details';
}
async function discoverDetails(env: Bindings, state: Sync) {
  // 상세 4쪽만 읽는다. 미완료 위치는 저장되어 다음 방문 요청에서 이어진다.
  const pages = state.pending.slice(0, 4); const candidates: CatalogTrack[] = [];
  for (const page of pages) {
    const html = await source(`https://stellive.me/music/${page.page}`);
    const body = html.match(/<!--BeforeDocument[^>]*-->(.*?)<!--AfterDocument/s)?.[1];
    if (!body) throw new Error('official_detail_incomplete');
    const ids = [...new Set([...body.matchAll(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/g)].map(m => m[1]))];
    if (!ids.length) throw new Error('official_video_unconfirmed');
    candidates.push(...ids.map(id => fromPage(page, id)));
  }
  for (let i = 0; i < candidates.length; i += 50) await verifyAndInsert(env, candidates.slice(i, i + 50));
  state.knownPages.push(...pages.map(p => p.page));
  state.pending.splice(0, pages.length); state.verifiedPages += pages.length;
  if (!state.pending.length) state.phase = 'channels';
}
async function discoverChannels(env: Bindings, state: Sync) {
  // 두 채널 쪽 이내: 비어 있는 기간이 길어도 마지막 확인 시점까지 순회한다.
  for (let n = 0; n < 2 && state.channel < seed.channels.length; n++) {
    const channel = seed.channels[state.channel];
    const data = await youtube<{ items: { snippet: { title: string }; contentDetails: { videoId: string; videoPublishedAt?: string } }[]; nextPageToken?: string }>(env, 'playlistItems', { part: 'snippet,contentDetails', playlistId: channel.playlist, maxResults: '50', ...(state.pageToken ? { pageToken: state.pageToken } : {}) });
    const candidates: CatalogTrack[] = []; let pastCutoff = false;
    for (const item of data.items) {
      const date = Date.parse(item.contentDetails.videoPublishedAt ?? '');
      if (Number.isFinite(date) && date <= state.cutoff) pastCutoff = true;
      if (!Number.isFinite(date) || date <= state.cutoff || excluded.test(item.snippet.title)) continue;
      const title = item.snippet.title; const cover = /cover|커버|歌ってみた/i.test(title);
      if (!cover && !/\boriginal\b|오리지널|\b(?:MV|M\/V)\b|official\s*(?:music|lyric|audio)|\|\s*Twinkle|별이 시작되는 곳/i.test(title)) continue;
      const id = item.contentDetails.videoId;
      if (!/^[\w-]{11}$/.test(id)) continue;
      candidates.push({ id, title, artist: channel.name, memberIds: channel.memberId === null ? [] : [channel.memberId], unit: null, kind: cover ? 'cover' : 'original', source: `https://www.youtube.com/watch?v=${id}`, publishedAt: date, embeddable: true });
    }
    await verifyAndInsert(env, candidates);
    if (pastCutoff || !data.nextPageToken) { state.channel++; state.pageToken = ''; }
    else state.pageToken = data.nextPageToken;
  }
  if (state.channel >= seed.channels.length) { state.phase = 'stats'; state.statsAfter = ''; }
}
async function refreshStats(env: Bindings, state: Sync) {
  const { results } = await env.DB.prepare('SELECT * FROM music_song WHERE video_id > ? ORDER BY video_id LIMIT 100').bind(state.statsAfter).all<Stored>();
  for (let start = 0; start < results.length; start += 50) {
    const rows = results.slice(start, start + 50);
    const data = await youtube<{ items: YVideo[] }>(env, 'videos', { part: 'snippet,status,statistics,contentDetails,liveStreamingDetails', id: rows.map(r => r.video_id).join(',') });
    const videos = new Map(data.items.map(v => [v.id, v])); const groups: D1PreparedStatement[][] = []; const now = Date.now();
    for (const row of rows) {
      const v = videos.get(row.video_id); const track = v ? videoMetadata(JSON.parse(row.data) as CatalogTrack, v) : null;
      const count = v?.statistics?.viewCount == null ? NaN : Number(v.statistics.viewCount);
      if (!track || !Number.isSafeInteger(count) || count < 0) { groups.push([env.DB.prepare("UPDATE music_song SET state='unavailable' WHERE video_id=?").bind(row.video_id)]); continue; }
      const queries: D1PreparedStatement[] = [];
      const high = Math.floor(count / milestoneStep) * milestoneStep;
      // 하나의 원자적 묶음에서 과거 최고 기준부터 새 기준까지 각각 기록한다.
      // 첫 조회(high_water NULL)는 기준만 저장하며 과거 소식은 생성하지 않는다.
      queries.push(env.DB.prepare(`INSERT OR IGNORE INTO music_milestone(video_id,threshold,reached_at)
        WITH RECURSIVE steps(n) AS (
          SELECT high_water + ? FROM music_song WHERE video_id=? AND high_water IS NOT NULL AND high_water + ? <= ?
          UNION ALL SELECT n + ? FROM steps WHERE n + ? <= ?
        ) SELECT ?,n,? FROM steps`).bind(milestoneStep, row.video_id, milestoneStep, high, milestoneStep, milestoneStep, high, row.video_id, now));
      queries.push(env.DB.prepare("UPDATE music_song SET data=?,views=?,high_water=MAX(COALESCE(high_water,0),?),checked_at=?,state='ready' WHERE video_id=? AND (checked_at IS NULL OR checked_at<=?)").bind(JSON.stringify(track), count, high, now, row.video_id, now));
      groups.push(queries);
    }
    // 영상별 INSERT와 UPDATE를 같은 트랜잭션에 둔다(중간 실패 후 재시도도 중복 없음).
    for (let i = 0; i < groups.length; i += 20) await env.DB.batch(groups.slice(i, i + 20).flat());
  }
  state.statsAfter = results.at(-1)?.video_id ?? state.statsAfter;
  if (results.length < 100) { state.phase = 'idle'; if (!state.discoveryFailed) state.cutoff = state.cycleAt; state.checkedAt = Date.now(); }
}
export async function musicSnapshot(env: Bindings): Promise<MusicSnapshot> {
  await initialize(env);
  let row = await env.DB.prepare("SELECT * FROM music_sync WHERE key='refresh'").first<Lock>();
  if (!row) throw new Error('music_sync_missing');
  const now = Date.now();
  if (env.YOUTUBE_API_KEY && row.next_at <= now) {
    const token = crypto.randomUUID();
    const lock = await env.DB.prepare("UPDATE music_sync SET lock_until=?,token=? WHERE key='refresh' AND lock_until<=? AND next_at<=? RETURNING payload").bind(now + 120_000, token, now, now).first<{ payload: string }>();
    if (lock) {
      const state = JSON.parse(lock.payload) as Sync; let nextAt = now + 800;
      if (state.phase === 'idle') { state.phase = 'official'; state.cycleAt = now; state.failed = false; state.discoveryFailed = false; state.channel = 0; state.pageToken = ''; }
      try {
        state.failed = false;
        if (state.phase === 'official') await discoverOfficial(env, state);
        else if (state.phase === 'details') await discoverDetails(env, state);
        else if (state.phase === 'channels') await discoverChannels(env, state);
        else await refreshStats(env, state);
        if ((state as Sync).phase === 'idle') nextAt = Date.now() + (state.discoveryFailed ? 60_000 : musicInterval);
      } catch (error) {
        state.failed = true; nextAt = Date.now() + 60_000;
        const phase = state.phase;
        // 공식 사이트의 응답 실패가 유튜브 새 영상·조회수 확인까지 막지 않게 한다.
        if (phase === 'official' || phase === 'details') { state.discoveryFailed = true; state.phase = 'channels'; nextAt = Date.now() + 1000; }
        else if (phase === 'channels') { state.discoveryFailed = true; state.channel++; state.pageToken = ''; if (state.channel >= seed.channels.length) state.phase = 'stats'; }
        const detail = error instanceof Error && /^(source_response_\d+|source_size|official_incomplete|official_detail_incomplete|official_video_unconfirmed)$/.test(error.message) ? error.message : error instanceof Error ? error.name : 'unknown';
        console.warn(JSON.stringify({ event: 'music_refresh_failed', phase, kind: detail }));
      }
      await env.DB.prepare("UPDATE music_sync SET payload=?,next_at=?,lock_until=0,token=NULL WHERE key='refresh' AND token=?").bind(JSON.stringify(state), nextAt, token).run();
    }
    row = await env.DB.prepare("SELECT * FROM music_sync WHERE key='refresh'").first<Lock>() ?? row;
  }
  const state = JSON.parse(row.payload) as Sync;
  const [songs, events] = await Promise.all([
    env.DB.prepare('SELECT * FROM music_song').all<Stored>(),
    env.DB.prepare('SELECT video_id AS videoId,MAX(threshold) AS threshold,MIN(threshold) AS firstThreshold,COUNT(*) AS steps,MAX(reached_at) AS reachedAt FROM music_milestone WHERE reached_at>? AND reached_at<=? GROUP BY video_id ORDER BY reachedAt DESC,threshold DESC,video_id LIMIT 50').bind(now - recentWindow, now).all<MusicSnapshot['milestones'][number]>()
  ]);
  const tracks: CatalogSong[] = songs.results.map(r => ({ ...JSON.parse(r.data) as CatalogTrack, views: r.views, checkedAt: r.checked_at, state: r.state === 'ready' && r.checked_at !== null && Date.now() - r.checked_at >= musicInterval ? 'stale' : r.state }));
  return { tracks, milestones: events.results, servedAt: Date.now(), checkedAt: state.checkedAt, refreshAfter: env.YOUTUBE_API_KEY ? row.lock_until > Date.now() ? 2000 : Math.max(1000, row.next_at - Date.now()) : musicInterval, working: state.phase !== 'idle', error: state.failed || state.discoveryFailed, connected: !!env.YOUTUBE_API_KEY, phase: state.phase, officialPages: state.officialPages, verifiedPages: state.verifiedPages };
}
