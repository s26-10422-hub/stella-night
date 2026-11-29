import { X } from 'lucide-react';

export default function MusicPlayer({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  return <div className="music-inline-player">
    <div className="music-player-heading"><span>{title}</span><button onClick={onClose} aria-label={`${title} 플레이어 닫기`}><X size={16} aria-hidden="true" /></button></div>
    <iframe key={id} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`} title={`${title} 유튜브 플레이어`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    <p>재생이 시작되지 않을 경우 영상 내 재생 버튼 선택 · 지역·연령·권리자 설정에 따른 재생 제한 가능</p>
  </div>;
}
