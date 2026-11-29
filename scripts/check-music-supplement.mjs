import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateSupplementVideo } from './music-supplement-validation.mjs';

const additions = JSON.parse(await readFile('src/musicSupplement.json', 'utf8'));
const seed = JSON.parse(await readFile('src/musicCatalog.json', 'utf8'));
const external = additions.filter(t => t.external);
const required = ['P59bE-v1Txo', '7VwRNtQZxHg', 'obS6uOy8vGs', 'vW2U2ZheON4', '6Q78RPXk2es', 'LcGrXP-xfHY', 'PlbkHHlKO7U', 'N_vYUNEktsA', 'Pag28N1mzxg', 'Mko9otH0ESc'];
for (const id of required) assert.ok(external.some(t => t.id === id), `확인된 외부곡 누락 ${id}`);
assert.ok(seed.tracks.some(t => t.id === 'DLFDx_CZwf8' && t.memberIds.includes(7)));
for (const id of ['eEnEH7IpQtc', '2jSW47-0smE', 'Y_ES-3ZVCf8']) {
  const track = seed.tracks.find(t => t.id === id);
  assert.deepEqual(track?.memberIds, [0], `강지 참여곡 누락 ${id}`);
  assert.ok(track.artist.includes('·'), `협업가수 누락 ${id}`);
}
// Same recording's publisher/member/Topic duplicates stay out of the catalog.
for (const id of ['pTUdjna2ObU', 'PJ5dGKTgdPc', 'fZ3IRmLx5gI', 'lae-GcDKZjo']) {
  assert.ok(!seed.tracks.some(t => t.id === id), `동일 음원 중복 ${id}`);
}
assert.equal(new Set(seed.tracks.map(t => t.id)).size, seed.tracks.length);
for (const track of external) {
  const stored = seed.tracks.find(t => t.id === track.id);
  assert.ok(stored);
  assert.deepEqual(stored.memberIds, track.memberIds);
  assert.equal(stored.channelId, track.external.channelId);
  assert.equal(stored.title, track.title);
  assert.equal(stored.source, track.external.source);
  assert.equal(stored.external, undefined);
  if (track.artist) assert.equal(stored.artist, track.artist);
  const video = {
    id: track.id,
    snippet: { channelId: track.external.channelId, description: track.external.credits.join('\n'), publishedAt: '2026-11-20T00:00:00Z', liveBroadcastContent: 'none' },
    status: { privacyStatus: 'public' }, contentDetails: { duration: 'PT3M30S' },
  };
  validateSupplementVideo(track, video, seed.channels);
  for (const change of [
    { snippet: { ...video.snippet, channelId: 'fan-reupload' } },
    { snippet: { ...video.snippet, description: '' } },
    { status: { privacyStatus: 'private' } },
    { contentDetails: { duration: 'PT30S' } },
    { id: 'other-video' },
  ]) assert.throws(() => validateSupplementVideo(track, { ...video, ...change }, seed.channels));
}
assert.ok(seed.tracks.find(t => t.id === 'Pag28N1mzxg').artist.includes('요미'));
console.log(`통과: 외부 채널 ${external.length}개·Colorful Tempo·멤버/협업가수 연결·영상별 출처/크레딧·비공개/재업로드/짧은 영상 차단·중복 없음`);
