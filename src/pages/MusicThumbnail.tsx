import { ImageOff } from 'lucide-react';
import { useState } from 'react';

export default function MusicThumbnail({ id }: { id: string }) {
  const [failed, setFailed] = useState(false);
  return <span className="music-video-thumbnail" aria-hidden="true">{failed ? <span className="music-thumbnail-missing"><ImageOff size={20} /><small>썸네일 없음</small></span> : <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} width={320} height={180} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}</span>;
}
