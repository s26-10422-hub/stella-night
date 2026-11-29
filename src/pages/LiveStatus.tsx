import { ArrowUpRight } from "lucide-react";
import { channelUrl } from "../social";
import { elapsedText } from "../live";
import type { LiveViewState } from "../useLiveStatus";

const checkedFormat = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" });
export default function LiveStatus({ memberId, live }: { memberId: number; live: LiveViewState }) {
  const entry = live.data?.entries.find(e => e.memberId === memberId);
  const stale = !!entry && (live.failed || !!live.data?.failed || live.now - entry.checkedAt > 120_000);
  const status = entry ? stale ? "방송 정보 갱신 지연" : entry.online ? "방송 중" : "방송 꺼짐" : live.failed || live.data?.failed ? "방송 정보 조회 실패" : live.data && !live.data.configured ? "방송 정보 연결 전" : "방송 확인 중…";
  const url = channelUrl(memberId, "chzzk")!;
  return <a className={`member-live ${entry?.online && !stale ? "is-live" : ""}`} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${status}, 치지직 채널 새 창으로 열기`}>
    <span className="live-status-line"><span className="live-dot" aria-hidden="true" /><strong>{status}</strong><ArrowUpRight size={12} aria-hidden="true" /></span>
    {entry?.online && <><span className="live-title">{entry.title || "방송 제목 확인 중"}</span><span className="live-elapsed">{stale ? "마지막 조회 기준 방송 중 · 현재 상태 미확인" : elapsedText(entry.startedAt, live.now)}</span></>}
    {!entry && <span className="live-placeholder">{live.failed || live.data?.failed ? "자동 재시도 예정 · 채널에서 직접 확인 가능" : live.data?.configured ? "방송 목록 확인 중" : "채널에서 방송 상태 확인 가능"}</span>}
    {entry && <time className="live-checked" dateTime={new Date(entry.checkedAt).toISOString()}>{checkedFormat.format(entry.checkedAt)} 확인 · 한국 시간</time>}
  </a>;
}
