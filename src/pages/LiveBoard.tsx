import { ArrowUpRight, MonitorPlay, Radio } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { elapsedText, liveThumbnailUrl } from "../live";
import { members } from "../members";
import { channelUrl } from "../social";
import type { LiveViewState } from "../useLiveStatus";

const checkedFormat = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" });
function Thumbnail({ url, name }: { url: string | null; name: string }) {
  const [broken, setBroken] = useState(false);
  return url && !broken
    ? <img src={url} alt={`${name} 방송 썸네일`} width={480} height={270} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
    : <span className="board-image-placeholder"><MonitorPlay size={30} aria-hidden="true" /><span>{broken ? "썸네일 로딩 실패" : "썸네일 미제공"}</span></span>;
}

export default function LiveBoard({ group, live }: { group: string; live: LiveViewState }) {
  const selectedMembers = members.filter(m => group === "모든 별" || m.group === group);
  const broadcasts = selectedMembers.flatMap(member => {
    const entry = live.data?.entries.find(e => e.memberId === member.id && e.online);
    return entry ? [{ member, entry, stale: live.failed || !!live.data?.failed || live.now - entry.checkedAt > 120_000 }] : [];
  });
  const freshCount = broadcasts.filter(b => !b.stale).length;
  const failed = live.failed || live.data?.failed;
  const confirmed = live.data?.configured && !live.data.scanning && !failed && selectedMembers.every(m => {
    const entry = live.data?.entries.find(e => e.memberId === m.id);
    return entry && live.now - entry.checkedAt <= 120_000;
  });
  const message = failed ? "방송 정보 갱신 실패 · 이전 정보 유지 · 자동 재시도 예정"
    : live.data && !live.data.configured ? "방송 정보 확인 지연 · 각 멤버 채널에서 직접 확인 가능"
    : live.data?.scanning || !live.data ? "전체 방송 목록 조회 중 · 조회 완료된 방송부터 표시"
    : !confirmed ? "일부 방송 정보 갱신 지연 · 다음 조회 대기 중"
    : "썸네일 선택 시 치지직 방송으로 이동 · 새 창";
  return <section className="live-board" aria-labelledby="live-board-heading">
    <header className="board-heading"><div><h2 id="live-board-heading"><Radio size={19} aria-hidden="true" /> 지금, 별들의 방송</h2><p>{group === "모든 별" ? "전체 멤버" : group} 방송 모아보기</p></div><span className="board-count">{!freshCount && !confirmed ? "방송 확인 중" : `${freshCount}명 방송 중`}{broadcasts.length > freshCount && <small>이전 정보 {broadcasts.length - freshCount}명</small>}</span></header>
    <p className="board-notice" role="status">{message}</p>
    {broadcasts.length ? <div className="live-board-grid">{broadcasts.map(({ member, entry, stale }) => {
      const thumbnail = liveThumbnailUrl(entry.thumbnailUrl);
      return <a key={member.id} className={`broadcast-card${stale ? " is-stale" : ""}`} href={channelUrl(member.id, "chzzk") ?? undefined} target="_blank" rel="noopener noreferrer" style={{ "--star-color": member.color } as CSSProperties} aria-label={`${member.name}, ${stale ? "갱신 지연" : "방송 중"}, ${entry.title || "제목 확인 중"}, 치지직 방송 새 창으로 열기`}>
        <div className="broadcast-screen"><Thumbnail key={thumbnail} url={thumbnail} name={member.name} /><span className="broadcast-badge"><span />{stale ? "갱신 지연" : "방송 중"}</span><span className="broadcast-open"><ArrowUpRight size={16} aria-hidden="true" /> 치지직에서 보기</span></div>
        <div className="broadcast-info"><div className="broadcast-member"><strong>{member.name}</strong><span>{member.group}</span></div><h3>{entry.title || "방송 제목 확인 중"}</h3><p className="broadcast-time">{stale ? "마지막 조회 기준 방송 중 · 현재 상태 미확인" : elapsedText(entry.startedAt, live.now)}</p><time dateTime={new Date(entry.checkedAt).toISOString()}>{checkedFormat.format(entry.checkedAt)} 확인 · 한국 시간</time></div>
      </a>;
    })}</div> : <div className="board-empty"><MonitorPlay size={38} aria-hidden="true" /><h3>{confirmed ? "현재 방송 중인 멤버 없음" : failed ? "방송 정보 조회 실패" : live.data && !live.data.configured ? "방송 정보 연결 대기 중" : "방송 목록 조회 중"}</h3><p>{confirmed ? "방송 조회 완료 시 썸네일 표시" : "미확인 방송의 종료 여부 판단 보류"}</p></div>}
    <p className="board-footnote">실시간 영상이 아닌 방송 썸네일 · 방송 시작·종료 및 이미지 변경 반영 지연 가능</p>
  </section>;
}
