// 격리된 메모리 저장소와 가짜 서비스 응답으로 검사해요. 실제 유료 호출은 없어요.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const temp = await mkdtemp(join(tmpdir(), 'stella-social-'));
const sqlite = new DatabaseSync(':memory:');
const originalFetch = globalThis.fetch;
try {
  for (const [input, output] of [['src/social.ts', 'accounts.mjs'], ['worker/social.ts', 'worker.mjs'], ['src/live.ts', 'live-utils.mjs'], ['worker/live.ts', 'live-worker.mjs']]) {
    const source = (await readFile(input, 'utf8')).replace('"../src/social"', '"./accounts.mjs"').replace('"../src/live"', '"./live-utils.mjs"');
    await writeFile(join(temp, output), ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText);
  }
  sqlite.exec(await readFile('schema.sql', 'utf8'));
  const DB = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      return { bind(...args) { return { first: async () => statement.get(...args) ?? null, run: async () => statement.run(...args) }; }, all: async () => ({ results: statement.all() }) };
    },
    async batch(statements) { for (const statement of statements) await statement.run(); },
  };
  const { socialSnapshot } = await import(pathToFileURL(join(temp, 'worker.mjs')).href);
  const { accounts } = await import(pathToFileURL(join(temp, 'accounts.mjs')).href);
  const { liveSnapshot } = await import(pathToFileURL(join(temp, 'live-worker.mjs')).href);
  const { parseLiveDate, elapsedText, liveThumbnailUrl } = await import(pathToFileURL(join(temp, 'live-utils.mjs')).href);
  const calls = [];
  let fail = false;
  globalThis.fetch = async (input, options) => {
    assert.equal(options.redirect, 'manual', '실행 환경에서 지원하는 안전한 리디렉션 정책을 사용해요');
    const url = new URL(input);
    calls.push(url.hostname);
    if (fail) return new Response('{}', { status: 503 });
    if (url.hostname.includes('googleapis')) {
      const ids = url.searchParams.get('id')?.split(',') ?? ['resolved-handle'];
      return Response.json({ items: ids.map(id => ({ id, statistics: { subscriberCount: '123000', hiddenSubscriberCount: url.searchParams.get('forHandle') === '@airikanna' } })) });
    }
    if (url.pathname.endsWith('/lives')) {
      const page = Number(url.searchParams.get('next') || 0);
      return Response.json({ code: 200, content: { data: page === 0 ? [{ channelId: accounts[0].chzzk, liveTitle: '검사용 방송', openDate: '2026-11-17 20:00:00', liveThumbnailImageUrl: 'https://example.com/live_{type}.jpg' }] : [], page: { next: page < 12 ? String(page + 1) : null } } });
    }
    if (url.hostname.includes('chzzk')) return Response.json({ content: { data: Object.values(accounts).map(a => ({ channelId: a.chzzk, followerCount: 45678 })) } });
    throw new Error('허용하지 않은 외부 요청');
  };
  const env = { DB, X_BEARER_TOKEN: 'test-only' };
  let data = await socialSnapshot(env);
  assert.equal(calls.length, 0, '미연결 때 호출하지 않아요');
  assert.equal(data.stats.length, 32);
  assert.ok(data.stats.every(s => s.provider !== 'x'), 'X 항목을 제거했어요');
  Object.assign(env, { YOUTUBE_API_KEY: 'test-only', CHZZK_CLIENT_ID: 'test-only', CHZZK_CLIENT_SECRET: 'test-only' });
  const snapshots = await Promise.all([socialSnapshot(env), socialSnapshot(env)]);
  data = snapshots.find(d => d.stats.some(s => s.count === 123000));
  assert.ok(data);
  assert.equal(calls.filter(h => h.includes('chzzk')).length, 1, '동시 방문은 한 번만 조회해요');
  assert.equal(data.stats.find(s => s.memberId === 0 && s.provider === 'chzzk').count, 45678);
  assert.equal(data.stats.find(s => s.memberId === 15 && s.provider === 'youtube').state, 'hidden');
  const before = calls.length;
  await socialSnapshot(env);
  assert.equal(calls.length, before, '5분 안에는 캐시만 읽어요');
  const checkedAt = data.stats.find(s => s.memberId === 0 && s.provider === 'youtube').checkedAt;
  sqlite.exec('UPDATE social_refresh SET next_attempt_at = 0');
  fail = true;
  data = await socialSnapshot(env);
  const stale = data.stats.find(s => s.memberId === 0 && s.provider === 'youtube');
  assert.equal(stale.count, 123000, '조회 실패 때 이전 숫자를 유지해요');
  assert.equal(stale.checkedAt, checkedAt, '실패 때 확인 시각을 바꾸지 않아요');
  assert.equal(stale.state, 'stale');
  assert.ok(!calls.includes('api.x.com'), 'X 요청은 0회예요');
  fail = false;
  let live = await liveSnapshot(env);
  assert.equal(live.scanning, true);
  assert.equal(live.entries.length, 1, '불완전한 목록에서 방송 꺼짐을 추정하지 않아요');
  assert.equal(live.entries[0].title, '검사용 방송');
  assert.equal(live.entries[0].thumbnailUrl, 'https://example.com/live_480.jpg');
  assert.equal(liveThumbnailUrl('javascript:alert(1)'), null);
  assert.equal(liveThumbnailUrl('http://example.com/live.jpg'), null);
  assert.equal(liveThumbnailUrl(null), null);
  const liveCalls = calls.length;
  await liveSnapshot(env);
  assert.equal(calls.length, liveCalls, '라이브 요청도 중복 방지해요');
  sqlite.exec("UPDATE social_refresh SET next_attempt_at = 0 WHERE provider='live'");
  live = await liveSnapshot(env);
  assert.equal(live.scanning, false);
  assert.equal(live.entries.length, 16);
  assert.equal(live.entries.filter(e => !e.online).length, 15);
  assert.equal(parseLiveDate('2026-11-17 20:00:00'), Date.parse('2026-11-17T20:00:00+09:00'));
  assert.equal(elapsedText(parseLiveDate('2026-11-17 20:00:00'), Date.parse('2026-11-17T22:15:00+09:00')), '2시간 15분째 방송 중');
  sqlite.exec("UPDATE social_refresh SET next_attempt_at = 0 WHERE provider='live'");
  fail = true;
  live = await liveSnapshot(env);
  assert.equal(live.failed, true);
  assert.equal(live.entries.find(e => e.memberId === 0).online, true, '조회 실패를 방송 종료로 오인하지 않아요');
  assert.equal(live.entries.find(e => e.memberId === 0).thumbnailUrl, 'https://example.com/live_480.jpg', '실패 후 썸네일도 유지해요');
  console.log('통과: 32개 수치·동시 조회 잠금·캐시·실패 유지·X 제거·라이브 페이지 순회·불완전한 목록 오프라인 방지·한국 시간 경과 계산');
} finally {
  globalThis.fetch = originalFetch;
  sqlite.close();
  await rm(temp, { recursive: true });
}
