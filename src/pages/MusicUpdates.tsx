import { Play, Sparkles, TrendingUp } from 'lucide-react';
import { recentCover, visibleMilestones, type CatalogSong, type MusicSnapshot } from '../musicCatalogTypes';
import MusicThumbnail from './MusicThumbnail';

export const musicDate = (time: number) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(time);
export const musicTime = (time: number) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(time);
export const viewLabel = (song: CatalogSong) => song.views === null ? '조회수 확인 대기' : `${song.views.toLocaleString('ko-KR')}회`;

export default function MusicUpdates({ snapshot, now, onPlay }: { snapshot: MusicSnapshot | null; now: number; onPlay: (song: CatalogSong) => void }) {
  const recent = snapshot?.tracks.filter(t => recentCover(t, now)).sort((a, b) => b.publishedAt - a.publishedAt) ?? [];
  const byId = new Map(snapshot?.tracks.map(t => [t.id, t]));
  const milestones = visibleMilestones(snapshot?.milestones ?? [], now).filter(e => byId.has(e.videoId));
  const milestoneSong = (event: (typeof milestones)[number]) => <NewsSong key={event.videoId} song={byId.get(event.videoId)!} detail={`${(event.threshold / 10_000).toLocaleString('ko-KR')}만 회 돌파 · ${musicTime(event.reachedAt)} 확인`} onPlay={onPlay} />;
  return <section className="music-news" aria-label="새로운 음악 소식">
    <div className="music-news-column">
      <header><span className="music-news-icon"><Sparkles size={17} aria-hidden="true" /></span><div><h2>새로 도착한 목소리</h2><p>최근 7일의 커버곡</p></div><span className="music-news-count">{snapshot ? `${recent.length}곡` : '…'}</span></header>
      {!snapshot ? <p className="music-news-empty">새 커버곡 확인 중…</p> : recent.length === 0 ? <p className="music-news-empty">최근 7일 내 새 커버곡 없음{snapshot.error ? ' · 목록 갱신 지연' : ''}</p> : <><ul>{recent.slice(0, 3).map(t => <NewsSong key={t.id} song={t} detail={musicDate(t.publishedAt)} onPlay={onPlay} />)}</ul>{recent.length > 3 && <details className="music-news-more"><summary>새 커버곡 {recent.length - 3}곡 더 보기</summary><ul>{recent.slice(3).map(t => <NewsSong key={t.id} song={t} detail={musicDate(t.publishedAt)} onPlay={onPlay} />)}</ul></details>}</>}
    </div>
    <div className="music-news-column music-news-milestones">
      <header><span className="music-news-icon"><TrendingUp size={17} aria-hidden="true" /></span><div><h2>함께 쌓은 반짝임</h2><p>최근 7일의 돌파 소식 · 곡마다 최신 기록 한 번씩</p></div></header>
      {!snapshot ? <p className="music-news-empty">조회수 소식 확인 중…</p> : !milestones.length ? <p className="music-news-empty">최근 7일 내 새로운 돌파 소식 없음</p> : <><ul>{milestones.slice(0, 3).map(milestoneSong)}</ul>{milestones.length > 3 && <details className="music-news-more"><summary>돌파 소식 {milestones.length - 3}곡 더 보기</summary><ul className="music-milestone-extra" tabIndex={0} aria-label="추가 돌파 소식 · 목록 안에서 스크롤">{milestones.slice(3).map(milestoneSong)}</ul></details>}</>}
    </div>
  </section>;
}
function NewsSong({ song, detail, onPlay }: { song: CatalogSong; detail: string; onPlay: (song: CatalogSong) => void }) {
  return <li><button onClick={() => onPlay(song)} aria-label={`${song.artist} ${song.title} 소식에서 재생`}><span className="music-news-thumbnail"><MusicThumbnail key={song.id} id={song.id} /><Play size={15} aria-hidden="true" /></span><span><small>{song.artist}</small><strong>{song.title}</strong><em>{detail}</em></span></button></li>;
}
