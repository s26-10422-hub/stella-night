import { ArrowLeft, ArrowUpRight, Music2, Play, UserRound, X } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router";
import { members, type Member } from "../members";
import { musicCollections, type MusicCollection, type MusicTrack } from "../music";
import { musicVideos } from "../musicVideos";
import { useMusicCatalog } from "../useMusicCatalog";
import type { CatalogSong } from "../musicCatalogTypes";
import MusicPlayer from "./MusicPlayer";
import MusicUpdates, { musicTime } from "./MusicUpdates";
import AllMusic from "./AllMusic";
import { validMusicOrder } from "../musicOrder";
import MusicThumbnail from "./MusicThumbnail";
import "./music.css";

const filters = ["전체", "1기", "2기", "3기", "4기", "졸업"];

type Playback = { collectionId: string; title: string } | null;
type PlaybackControls = { playback: Playback; onPlay: (next: Playback) => void };

function TrackRow({ track, collection, index, playback, onPlay }: { track: MusicTrack; collection: MusicCollection; index: number } & PlaybackControls) {
  const titles = [track.title, ...(track.alternatives || [])];
  const selected = playback?.collectionId === collection.id && titles.includes(playback.title) ? playback.title : null;
  const video = selected ? musicVideos[collection.id]?.[selected] : undefined;
  const playable = !!musicVideos[collection.id]?.[track.title];
  return <li className="music-track">
    <div className="music-track-line">
    {playable && <button className="music-recommend-thumbnail" onClick={() => onPlay({ collectionId: collection.id, title: track.title })} aria-label={`${collection.name} ${track.title} 썸네일로 재생`}><MusicThumbnail id={musicVideos[collection.id][track.title].id} /></button>}
    <div className="music-track-main"><div className="music-track-labels"><span>{collection.memberId === undefined ? "단체·유닛곡" : index === 0 ? "대표곡" : "추천곡"}</span>{track.candidate && <span className="music-candidate">{titles.length > 1 ? "선택 대기" : "후보"}</span>}</div>
      {titles.length === 1 ? <h4>{playable ? <button className="music-title-play" onClick={() => onPlay({ collectionId: collection.id, title: track.title })} aria-label={`${collection.name} ${track.title} 사이트에서 재생`}>{track.title}</button> : track.title}</h4> : <div className="music-alternatives">{titles.map(title => <button key={title} onClick={() => onPlay({ collectionId: collection.id, title })} aria-label={`${collection.name} ${title} 사이트에서 재생`}><Play size={12} aria-hidden="true" />{title}</button>)}</div>}
    </div>
    {titles.length === 1 && (playable ? <button className="music-play-button" onClick={() => onPlay(selected ? null : { collectionId: collection.id, title: track.title })} aria-label={`${collection.name} ${track.title} ${selected ? "재생 닫기" : "사이트에서 재생"}`} aria-expanded={!!selected}>{selected ? <X size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}</button> : <span className="music-video-pending">곡 확인 대기</span>)}
    </div>
    {video && <MusicPlayer id={video.id} title={`${collection.name} · ${selected}`} onClose={() => onPlay(null)} />}
  </li>;
}

function CollectionSongs({ collection, onProfile, playback, onPlay }: { collection: MusicCollection; onProfile: (member: Member) => void } & PlaybackControls) {
  const member = members.find(m => m.id === collection.memberId);
  return <article className={`music-song-block${member ? "" : " music-unit-songs"}`} style={{ "--music-color": member?.color || "#bdb2e8" } as CSSProperties} aria-labelledby={`songs-${collection.id}`}>
    <header className="music-song-block-heading"><div><h3 id={`songs-${collection.id}`}>{member ? collection.name : "함께 부른 노래"}</h3><p>{collection.tracks.length}곡{collection.tracks.some(t => t.candidate) ? " · 후보 포함" : ""}</p></div>{member && <button onClick={() => onProfile(member)} aria-label={`${member.name} 멤버 소개`}><UserRound size={12} aria-hidden="true" />멤버 소개<ArrowUpRight size={12} aria-hidden="true" /></button>}</header>
    <ol>{collection.tracks.map((track, i) => <TrackRow key={track.title} track={track} index={i} collection={collection} playback={playback} onPlay={onPlay} />)}</ol>
  </article>;
}

export default function MusicLibrary({ onBack, onProfile }: { onBack: () => void; onProfile: (member: Member) => void }) {
  const [params, setParams] = useSearchParams();
  const locationKey = params.toString();
  const [playback, setPlayback] = useState<Playback>(null);
  const [catalogPlayback, setCatalogPlayback] = useState<CatalogSong | null>(null);
  useEffect(() => { setPlayback(null); setCatalogPlayback(null); }, [locationKey]);
  useEffect(() => { if (catalogPlayback) document.querySelector('.music-selected-song')?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }, [catalogPlayback]);
  const { snapshot, failed, retry } = useMusicCatalog();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const offset = snapshot ? snapshot.servedAt - Date.now() : 0; setNow(Date.now() + offset); const timer = setInterval(() => setNow(Date.now() + offset), 60_000); return () => clearInterval(timer); }, [snapshot]);
  const mode = params.get('library') === 'all' ? 'all' : 'recommended';
  const playCatalog = (song: CatalogSong) => { setPlayback(null); setCatalogPlayback(song); };
  const playRecommended = (next: Playback) => { setCatalogPlayback(null); setPlayback(next); };
  const change = (key: string, value: string) => { setPlayback(null); setCatalogPlayback(null); setParams(previous => { const p = new URLSearchParams(previous); if (key === 'reset') { ['q', 'artist', 'page', 'collection'].forEach(k => p.delete(k)); } else { if (value) p.set(key, value); else p.delete(key); if (key !== 'page') p.delete('page'); if (key === 'library') { p.delete('artist'); p.delete('q'); } } return p; }, { replace: key === 'q' }); };
  const filter = filters.includes(params.get("collection") || "") ? params.get("collection")! : "전체";
  const visible = musicCollections.filter(c => filter === "전체" || c.group === filter);
  const units = visible.filter(c => c.memberId === undefined);
  const selectFilter = (next: string) => { setPlayback(null); setCatalogPlayback(null); setParams(previous => { const p = new URLSearchParams(previous); if (next === "전체") p.delete("collection"); else p.set("collection", next); p.delete("artist"); p.delete('page'); return p; }); };
  return <section className="music-library" aria-labelledby="music-heading">
    <button className="back-sky" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" />은하수로 돌아가기</button>
    <header className="music-heading"><div><p>멤버별 음악 서재</p><h1 id="music-heading">별들이 남긴 노래</h1><span>함께 부른 노래부터, 각자의 목소리까지.</span></div><div className="music-heading-mark" aria-hidden="true"><Music2 size={27} /><span>음악으로 만나는 별들</span></div></header>
    <MusicUpdates snapshot={snapshot} now={now} onPlay={playCatalog} />
    <div className="music-sync-note" role="status">{failed ? '음악 소식 연결 지연 · 마지막으로 확인한 목록 유지' : !snapshot ? '음악 소식 연결 중…' : !snapshot.connected ? '음악 소식 확인 지연 · 마지막 목록 표시' : snapshot.error ? '음악 소식 갱신 지연 · 잠시 후 자동 재시도' : snapshot.working ? '음악 소식 확인 중…' : `음악 소식 ${snapshot.checkedAt ? musicTime(snapshot.checkedAt) : ''} 확인 · 열람 중 1시간 간격 갱신`}{(failed || snapshot?.error || (snapshot && !snapshot.connected)) && <button onClick={retry}>다시 확인</button>}</div>
    {catalogPlayback && <div className="music-selected-song"><MusicPlayer id={catalogPlayback.id} title={`${catalogPlayback.artist} · ${catalogPlayback.title}`} onClose={() => setCatalogPlayback(null)} /></div>}
    <div className="music-library-modes" role="group" aria-label="음악 목록 선택"><button aria-pressed={mode === 'recommended'} onClick={() => change('library', '')}>추천곡<span>팬의 마음으로 고른 노래</span></button><button aria-pressed={mode === 'all'} onClick={() => change('library', 'all')}>전체곡<span>{snapshot ? `${snapshot.tracks.length.toLocaleString('ko-KR')}개의 노래` : '모든 별의 음악 기록'}</span></button></div>
    <div className="music-filters" role="group" aria-label="음악 기수 필터">{filters.map(f => <button key={f} aria-pressed={filter === f} onClick={() => selectFilter(f)}>{f}</button>)}</div>
    <p className="music-listen-note">곡명 또는 재생 버튼 선택으로 사이트 내 감상 · 한 번에 한 곡 재생</p>
    {mode === 'all' ? <div id="music-tracklist" tabIndex={-1} className="music-tracklist"><AllMusic snapshot={snapshot} filter={filter} artist={params.get('artist') ?? ''} query={params.get('q') ?? ''} page={Number(params.get('page')) || 1} order={validMusicOrder(params.get('sort'))} onChange={change} onPlay={playCatalog} /></div> : <div id="music-tracklist" tabIndex={-1} className="music-tracklist music-all-songs">{units.map(unit => <section className="music-unit-section" key={unit.id} aria-labelledby={`unit-${unit.id}`}>
      <header className="music-unit-heading"><h2 id={`unit-${unit.id}`}>{unit.name}</h2>{unit.group !== "단체" && <span>{unit.group}</span>}</header>
      <CollectionSongs collection={unit} onProfile={onProfile} playback={playback} onPlay={playRecommended} />
      <div className="music-member-songs">{visible.filter(c => c.memberId !== undefined && c.group === unit.group).map(c => <CollectionSongs key={c.id} collection={c} onProfile={onProfile} playback={playback} onPlay={playRecommended} />)}</div>
    </section>)}</div>}
    <details className="music-source"><summary>음악 안내</summary><p><a href="https://stellive.me/music" target="_blank" rel="noopener noreferrer">공식 MUSIC 목록</a>과 공식·멤버 채널의 공개 음악 영상 모음<br />외부 참여곡: 게임사·배급사 등 공식 영상에서 가창 참여가 확인된 곡 포함 · 신규 외부곡은 확인 후 추가 · 일부 누락 가능<br />추천곡은 팬 선곡이며 공식 대표곡·멤버 본인의 추천과 무관<br />최근 커버: 공개 후 7일 이내 · 돌파 소식: 확인 후 7일 미만의 최신 기록을 곡당 한 번씩 표시 · 최대 50곡<br />돌파 시각은 실제 통과 순간이 아닌 사이트 확인 시각 · 과거 기록 소급 없음<br />음악 정보: 화면 열람 중 1시간 간격 갱신<br />영상 선택 시 유튜브 연결 · 한 번에 한 곡 재생 · 권리자 설정에 따라 재생 제한 가능</p></details>
  </section>;
}
