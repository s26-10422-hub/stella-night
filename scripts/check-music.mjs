// 실제 곡의 수치나 돌파 기록을 바꾸지 않는 격리 검사.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
const temp = await mkdtemp(join(tmpdir(), 'stella-music-'));
const sqlite = new DatabaseSync(':memory:');
const originalFetch = globalThis.fetch; const originalNow = Date.now;
let clock = Date.now(); Date.now = () => clock;
try {
  const seed = JSON.parse(await readFile('src/musicCatalog.json', 'utf8'));
  await writeFile(join(temp, 'seed.mjs'), `export default ${JSON.stringify(seed)}`);
  for (const [input, output] of [['src/musicCatalogTypes.ts', 'utils.mjs'], ['worker/music.ts', 'music.mjs']]) {
    const code = (await readFile(input, 'utf8')).replace("'../src/musicCatalog.json'", "'./seed.mjs'").replace("'../src/musicCatalogTypes'", "'./utils.mjs'");
    await writeFile(join(temp, output), ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText);
  }
  sqlite.exec(await readFile('schema.sql', 'utf8'));
  const DB = { prepare(sql) { const s = sqlite.prepare(sql); const methods = args => ({ bind: (...next) => methods(next), first: async () => s.get(...args) ?? null, all: async () => ({ results: s.all(...args) }), run: async () => s.run(...args) }); return methods([]); }, async batch(statements) { sqlite.exec('BEGIN'); try { const out = []; for (const s of statements) out.push(await s.run()); sqlite.exec('COMMIT'); return out; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } } };
  const { musicSnapshot, videoMetadata } = await import(pathToFileURL(join(temp, 'music.mjs')).href);
  const scheduledCode = (await readFile('worker/cloudflare.ts', 'utf8')).replace("'./index'", "'./app.mjs'").replace("'./music'", "'./music.mjs'");
  await writeFile(join(temp, 'app.mjs'), 'export default { fetch: () => new Response("ok") };');
  await writeFile(join(temp, 'cloudflare.mjs'), ts.transpileModule(scheduledCode, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText);
  const { default: cloudflare } = await import(pathToFileURL(join(temp, 'cloudflare.mjs')).href);
  const { recentCover, recentWindow, newMilestones, musicInterval, catalogMemberIds, visibleMilestones } = await import(pathToFileURL(join(temp, 'utils.mjs')).href);
  assert.equal(musicInterval, 60 * 60_000);
  const env = { DB }; let calls = 0; let fail = false; let unavailable = false; let count = 99_999;
  const target = seed.tracks[0].id;
  const rawVideo = (id, views) => ({ id, snippet: { title: '검사용 커버곡', channelId: seed.channels[0].id, channelTitle: '검사용 채널', publishedAt: new Date(clock - 1000).toISOString(), liveBroadcastContent: 'none' }, status: { privacyStatus: 'public', embeddable: true }, statistics: { viewCount: String(views) }, contentDetails: { duration: 'PT3M10S' }, liveStreamingDetails: { actualStartTime: '2026-01-01T00:00:00Z', actualEndTime: '2026-01-01T00:03:10Z' } });
  globalThis.fetch = async (input, options) => {
    assert.equal(options.redirect, 'manual'); calls++;
    if (fail) return new Response('{}', { status: 503 });
    const url = new URL(input);
    if (url.hostname === 'stellive.me') return new Response('<div>총 <span>1</span>건</div><div class="bh_title ff-nn"><a href="/music/14693"><span class="bh">검사 Cover</span></a></div><div class="name ff-nn">Tokino Mary</div>');
    if (url.pathname.endsWith('playlistItems')) return Response.json({ items: [] });
    assert.ok(url.hostname.endsWith('googleapis.com'));
    return Response.json({ items: url.searchParams.get('id').split(',').filter(id => !unavailable || id !== target).map(id => rawVideo(id, id === target ? count : 99_999)) });
  };
  let data = await musicSnapshot(env);
  assert.equal(calls, 0); assert.equal(data.tracks.length, seed.tracks.length);
  env.YOUTUBE_API_KEY = 'test-only';
  function setPhase(phase) { const r = sqlite.prepare("SELECT payload FROM music_sync WHERE key='refresh'").get(); const state = JSON.parse(r.payload); state.phase = phase; state.statsAfter = ''; state.failed = false; state.discoveryFailed = false; sqlite.prepare("UPDATE music_sync SET payload=?,next_at=0,lock_until=0 WHERE key='refresh'").run(JSON.stringify(state)); }
  async function finishStats() { setPhase('stats'); for (let n = 0; n < 20; n++) { data = await musicSnapshot(env); if (!data.working) return data; clock += 2000; } throw new Error('통계 순회 미완료'); }
  await finishStats();
  assert.equal(data.milestones.length, 0, '첫 조회는 과거 돌파를 만들지 않음');
  assert.equal(data.tracks.find(t => t.id === target).views, 99_999);
  const before = calls; await musicSnapshot(env); assert.equal(calls, before, '1시간 이내 공유 값만 조회');
  count = 350_001; clock += musicInterval; await finishStats();
  let events = sqlite.prepare('SELECT * FROM music_milestone WHERE video_id=? ORDER BY threshold').all(target);
  assert.deepEqual(events.map(e => e.threshold), [100_000, 200_000, 300_000]);
  assert.equal(data.milestones[0].threshold, 300_000); assert.equal(data.milestones[0].steps, 3);
  await finishStats(); assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM music_milestone').get().n, 3, '같은 기준 중복 없음');
  count = 20_000; await finishStats(); count = 350_000; await finishStats(); assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM music_milestone').get().n, 3, '감소 후 재돌파 중복 없음');
  count = 400_000; await finishStats(); assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM music_milestone').get().n, 4, '경계값 포함');
  assert.equal(data.milestones.filter(e => e.videoId === target).length, 1, '서로 다른 시각의 같은 곡도 한 번만 표시');
  assert.equal(data.milestones.find(e => e.videoId === target).threshold, 400_000);
  const event = (videoId, reachedAt, threshold = 100_000) => ({ videoId, reachedAt, threshold, firstThreshold: threshold, steps: 1 });
  const visible = visibleMilestones([event('same', clock - 2), event('same', clock - 1, 200_000), event('expired', clock - recentWindow), event('recent', clock - recentWindow + 1), event('future', clock + 1)], clock);
  assert.deepEqual(visible.map(e => e.videoId), ['same', 'recent']);
  assert.equal(visible[0].threshold, 200_000);
  sqlite.prepare('INSERT INTO music_milestone(video_id,threshold,reached_at) VALUES(?,?,?)').run(target, 900_000, clock - recentWindow);
  sqlite.prepare('INSERT INTO music_milestone(video_id,threshold,reached_at) VALUES(?,?,?)').run(target, 1_000_000, clock + recentWindow);
  data = await musicSnapshot(env);
  assert.equal(data.milestones.find(e => e.videoId === target).threshold, 400_000, '7일 경계와 미래 기록은 조회에서도 제외');
  const saved = data.tracks.find(t => t.id === target);
  fail = true; setPhase('stats'); data = await musicSnapshot(env);
  assert.equal(data.error, true); assert.equal(data.tracks.find(t => t.id === target).views, saved.views); assert.equal(data.tracks.find(t => t.id === target).checkedAt, saved.checkedAt, '실패 시 기존 시각 유지');
  fail = false; unavailable = true; await finishStats(); assert.equal(data.tracks.find(t => t.id === target).state, 'unavailable'); assert.equal(data.tracks.find(t => t.id === target).views, saved.views);
  unavailable = false; setPhase('stats'); const concurrent = calls; await Promise.all([musicSnapshot(env), musicSnapshot(env), musicSnapshot(env)]); assert.equal(calls - concurrent, 2, '동시 방문 시 한 묶음(100개)만 확인');
  assert.equal(recentCover({ kind: 'cover', publishedAt: clock - recentWindow + 1 }, clock), true);
  assert.equal(recentCover({ kind: 'cover', publishedAt: clock - recentWindow }, clock), true);
  assert.equal(recentCover({ kind: 'cover', publishedAt: clock - recentWindow - 1 }, clock), false);
  assert.equal(recentCover({ kind: 'cover', publishedAt: clock + 1 }, clock), false);
  assert.equal(recentCover({ kind: 'original', publishedAt: clock }, clock), false);
  assert.deepEqual(newMilestones(null, 9_000_000), []); assert.deepEqual(newMilestones(100_000, 300_000), [200_000, 300_000]);
  assert.deepEqual(catalogMemberIds({ artist: 'Mystic & Universe', memberIds: [], title: '검사용 합창', unit: '2기' }), [1, 15, 3, 4, 5, 6]);
  assert.deepEqual(catalogMemberIds({ artist: '스텔라이브', memberIds: [], title: '[STELLIVE] ABYSS - 별이 시작되는 곳', unit: null }), [11, 12, 13, 14]);
  assert.ok(videoMetadata(seed.tracks[0], rawVideo(target, 1), true), '일반 공개로 끝난 최초 공개 영상도 포함');
  setPhase('official'); fail = true; data = await musicSnapshot(env); assert.equal(data.phase, 'channels', '홈페이지 장애가 조회수 갱신을 막지 않음');
  fail = false; setPhase('channels'); for (let i = 0; i < 10; i++) { data = await musicSnapshot(env); if (data.phase === 'stats') break; clock += 2000; } assert.equal(data.phase, 'stats', '모든 공식 채널 확인 후 조회수 단계 진입');
  const sources = seed.tracks.map(t => t.id); assert.equal(new Set(sources).size, sources.length);
  // Invoke the actual native scheduled handler, without any browser or HTTP heartbeat.
  fail = false; setPhase('official');
  const scheduledLogs = []; const originalInfo = console.info;
  async function scheduledTick() {
    console.info = value => scheduledLogs.push(JSON.parse(value));
    try { await cloudflare.scheduled({ scheduledTime: clock }, env); }
    finally { console.info = originalInfo; }
    data = await musicSnapshot(env); // Cooldown read only; no second work step.
  }
  let ticks = 0;
  do { clock += 60_000; await scheduledTick(); ticks++; } while (data.working && ticks < 100);
  assert.equal(data.working, false, '분당 외부 호출만으로 전체 갱신 완료');
  assert.equal(data.error, false);
  assert.equal(data.refreshAfter, musicInterval, '완료 후 1시간 대기');
  const afterHeartbeat = calls;
  for (let minute = 0; minute < 59; minute++) { clock += 60_000; await scheduledTick(); }
  assert.equal(calls, afterHeartbeat, '분당 호출하더라도 대기 중에는 외부 재조회 없음');
  assert.equal(scheduledLogs.length, ticks + 59);
  assert.equal(scheduledLogs.at(-1).status, 'waiting');
  assert.ok(scheduledLogs.every(log => log.event === 'music_scheduled_refresh'));
  const cfConfig = JSON.parse((await readFile('wrangler.cloudflare.jsonc', 'utf8')).replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(cfConfig.main, 'worker/cloudflare.ts');
  assert.deepEqual(cfConfig.triggers.crons, ['* * * * *']);
  const bazeConfig = await readFile('wrangler.jsonc', 'utf8');
  assert.ok(!bazeConfig.includes('worker/cloudflare.ts'));
  fail = true; setPhase('stats'); clock += 60_000;
  await assert.rejects(() => scheduledTick(), /music_scheduled_refresh_delayed/);
  assert.equal(scheduledLogs.at(-1).status, 'delayed');
  fail = false;
  console.log(`통과: 네이티브 예약 ${ticks}회로 무방문 전체 갱신·완료 후59분 외부 조회0회·실패 보고·BAZE 분리`);
  console.log(`통과: ${seed.tracks.length}곡·첫 조회 기준·10만 경계·곡별 통합·중복/재돌파 방지·실패 유지·없는 영상·동시 방문 잠금·1시간 공유 갱신·7일/미래 경계·최초 공개 영상·장애 분리·채널 순회`);
} finally { globalThis.fetch = originalFetch; Date.now = originalNow; sqlite.close(); await rm(temp, { recursive: true, force: true }); }
