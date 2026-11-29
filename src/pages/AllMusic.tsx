import { Play, Search } from 'lucide-react';
import { members } from '../members';
import { catalogMemberIds, type CatalogSong, type MusicSnapshot } from '../musicCatalogTypes';
import { musicDate, musicTime, viewLabel } from './MusicUpdates';
import { compareMusic, isRecommendedSong, musicOrders, type MusicOrder } from '../musicOrder';
import MusicThumbnail from './MusicThumbnail';

type Props = { snapshot: MusicSnapshot | null; filter: string; artist: string; query: string; page: number; order: MusicOrder; onChange: (key: string, value: string) => void; onPlay: (song: CatalogSong) => void };
const normalize = (s: string) => s.normalize('NFKC').toLocaleLowerCase('ko-KR').replace(/\s+/g, '');
export default function AllMusic({ snapshot, filter, artist, query, page, order, onChange, onPlay }: Props) {
  const eligible = members.filter(m => filter === '전체' || m.group === filter);
  const needle = normalize(query);
  const songs = (snapshot?.tracks ?? []).filter(t => { const ids = catalogMemberIds(t); return (filter === '전체' || t.unit === filter || ids.some(id => members.find(m => m.id === id)?.group === filter)) && (!artist || ids.includes(Number(artist))) && (!needle || normalize(`${t.title} ${t.youtubeTitle ?? ''} ${t.artist}`).includes(needle)); }).sort((a, b) => compareMusic(order, a, b));
  const pages = Math.max(1, Math.ceil(songs.length / 40)); const current = Math.min(pages, Math.max(1, Math.floor(page)));
  return <section className="music-catalog" aria-labelledby="catalog-heading">
    <div className="music-catalog-tools"><label className="music-catalog-search" htmlFor="music-search"><span>곡명·멤버 검색</span><div><Search size={16} aria-hidden="true" /><input id="music-search" name="music-search" type="search" value={query} onChange={e => onChange('q', e.target.value)} placeholder="예: Drowning…" autoComplete="off" /></div></label><label htmlFor="music-artist"><span>멤버</span><select id="music-artist" name="music-artist" value={artist} onChange={e => onChange('artist', e.target.value)}><option value="">모든 멤버·유닛</option>{eligible.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label><label htmlFor="music-order"><span>정렬</span><select id="music-order" name="music-order" value={order} onChange={e => onChange('sort', e.target.value)}>{musicOrders.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label></div>
    <header className="music-catalog-heading"><h2 id="catalog-heading">전체곡 <span>{snapshot ? songs.length.toLocaleString('ko-KR') : '…'}</span></h2><p>{order === 'recommended' ? '팬 추천곡 우선 · 나머지는 최신순' : order === 'views' ? '미확인 수치는 마지막에 표시' : '영상 공개일 기준'}</p></header>
    {!snapshot ? <p role="status" className="music-catalog-empty">확인된 곡 목록 불러오는 중…</p> : !songs.length ? <div className="music-catalog-empty"><p>조건에 맞는 곡 없음</p><button onClick={() => { onChange('reset', ''); }}>검색·필터 초기화</button></div> : <>
      <ol className="music-catalog-list" start={(current - 1) * 40 + 1}>{songs.slice((current - 1) * 40, current * 40).map(t => <li key={t.id} className="music-catalog-row">
        <button className="music-catalog-thumbnail" onClick={() => onPlay(t)} aria-label={`${t.artist} ${t.title} 썸네일로 재생`}><MusicThumbnail key={t.id} id={t.id} /><span className="music-thumbnail-play"><Play size={20} aria-hidden="true" /></span></button>
        <div className="music-catalog-main"><div className="music-catalog-tags"><span>{t.kind === 'cover' ? '커버곡' : '오리지널'}</span>{isRecommendedSong(t.id) && <span className="music-recommended-mark">추천곡</span>}<time dateTime={new Date(t.publishedAt).toISOString()}>{musicDate(t.publishedAt)}</time></div><button className="music-catalog-title" onClick={() => onPlay(t)} aria-label={`${t.artist} ${t.title} 전체곡에서 재생`}>{t.title}</button><p>{t.artist}</p></div>
        <div className="music-catalog-views"><strong>{viewLabel(t)}</strong><span>{t.checkedAt ? `${musicTime(t.checkedAt)} 확인` : '첫 조회 준비 중'}</span>{t.state !== 'ready' && t.views !== null && <small>{t.state === 'unavailable' ? '영상 정보 확인 불가 · 마지막 수치' : '갱신 지연 · 마지막 수치'}</small>}{!t.embeddable && <small>사이트 내 재생 제한</small>}</div>
        <button className="music-catalog-play" onClick={() => onPlay(t)} aria-label={`${t.artist} ${t.title} 재생`}><Play size={16} aria-hidden="true" /></button>
      </li>)}</ol>
      <nav className="music-pagination" aria-label="전체곡 페이지"><button disabled={current === 1} onClick={() => onChange('page', String(current - 1))}>이전</button><span>{current} / {pages}</span><button disabled={current === pages} onClick={() => onChange('page', String(current + 1))}>다음</button></nav>
    </>}
  </section>;
}
