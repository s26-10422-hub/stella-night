import { ArrowLeft, ArrowUpRight, ChevronRight, CircleHelp, List, MonitorPlay, Radio, RefreshCw, Youtube } from "lucide-react";
import type { CSSProperties } from "react";
import { useSearchParams } from "react-router";
import { groups, members, type Member } from "../members";
import { accounts, channelUrl, providerNames, providers, type Provider, type SocialResponse, type SocialStat } from "../social";
import "./directory.css";
import LiveStatus from "./LiveStatus";
import type { LiveViewState } from "../useLiveStatus";
import LiveBoard from "./LiveBoard";

const groupInfo: Record<string, { title: string; subtitle: string }> = {
  "대표": { title: "대표", subtitle: "스텔라이브를 이끄는 별" },
  "1기": { title: "에버리스", subtitle: "Everys" },
  "2기": { title: "유니버스", subtitle: "Universe" },
  "3기": { title: "클리셰", subtitle: "Cliché" },
  "4기": { title: "어비스", subtitle: "ABYSS" },
  "졸업": { title: "함께했던 별", subtitle: "구 1기 미스틱 · Mystic" },
};
const numberFormat = new Intl.NumberFormat("ko-KR");
const timeFormat = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" });
export function PlatformIcon({ provider }: { provider: Provider }) {
  return provider === "youtube" ? <Youtube size={15} aria-hidden="true" /> : <Radio size={15} aria-hidden="true" />;
}
function stateText(stat?: SocialStat, loading?: boolean) {
  if (!stat) return loading ? "불러오는 중…" : "연결 전";
  if (stat.count !== null) return numberFormat.format(stat.count) + "명";
  return ({ ready: "확인 불가", stale: "갱신 지연", missing_key: "연결 전", unverified: "계정 미확인", unavailable: "확인 불가", error: "조회 실패", hidden: "비공개", pending: "확인 중…" })[stat.state];
}
export function SocialStats({ memberId, data, loading, failed }: { memberId: number; data?: SocialResponse; loading: boolean; failed: boolean }) {
  return <div className="social-stats" aria-label="구독자와 팔로워 수">{providers.map(provider => {
    const stat = data?.stats.find(s => s.memberId === memberId && s.provider === provider);
    const url = channelUrl(memberId, provider);
    const stale = stat?.count !== null && stat?.count !== undefined && (stat.state === "stale" || failed);
    const label = stat ? stateText(stat) : failed ? "조회 실패" : !url ? "계정 미확인" : stateText(undefined, loading);
    const content = <><span className={`platform-label platform-${provider}`}><PlatformIcon provider={provider} /><span>{providerNames[provider]}<small>{provider === "youtube" ? accounts[memberId]?.youtubeLabel || "구독자" : "팔로워"}</small></span></span><span className={`social-count ${stat?.count != null ? "has-count" : ""}`}>{label}{stale && <small>갱신 지연</small>}{stat?.checkedAt && <time dateTime={new Date(stat.checkedAt).toISOString()}>{timeFormat.format(stat.checkedAt)} 확인</time>}</span>{url && <ArrowUpRight size={12} className="social-arrow" aria-hidden="true" />}</>;
    return url ? <a key={provider} className="social-stat" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${providerNames[provider]} ${provider === "youtube" ? "구독자" : "팔로워"} ${label}, 채널 새 창으로 열기`}>{content}</a> : <div className="social-stat is-unverified" key={provider}>{content}</div>;
  })}</div>;
}

export default function MemberDirectory({ group, onGroup, onBack, onSelect, data, loading, failed, onRefresh, live }: { group: string; onGroup: (group: string) => void; onBack: () => void; onSelect: (member: Member) => void; data?: SocialResponse; loading: boolean; failed: boolean; onRefresh: () => void; live: LiveViewState }) {
  const [params, setParams] = useSearchParams();
  const display = params.get("display") === "board" ? "board" : "list";
  const setDisplay = (next: "board" | "list") => setParams(previous => {
    const updated = new URLSearchParams(previous);
    if (next === "list") updated.delete("display"); else updated.set("display", next);
    return updated;
  }, { replace: true });
  const visibleGroups = group === "모든 별" ? groups.slice(1) : [group];
  const failingServices = data ? providers.filter(p => data.services[p] && data.stats.some(s => s.provider === p && (s.state === "error" || s.state === "stale"))) : [];
  return <section className="member-view directory-view" aria-labelledby="directory-heading">
    <button className="back-sky" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> 밤하늘로 돌아가기</button>
    <div className="directory-heading"><div><h1 id="directory-heading">밤하늘을 채우는 별들</h1><p>기수별 멤버 소개와 방송 정보</p></div></div>
    <div className="directory-display" role="group" aria-label="보기 방식"><button aria-pressed={display === "list"} onClick={() => setDisplay("list")}><List size={16} aria-hidden="true" />멤버 목록</button><button aria-pressed={display === "board"} onClick={() => setDisplay("board")}><MonitorPlay size={16} aria-hidden="true" />방송 전광판</button></div>
    <div className="directory-toolbar"><div className="member-filters" role="group" aria-label="기수별 멤버 필터">{groups.map(g => <button key={g} aria-pressed={group === g} onClick={() => onGroup(g)}>{g === "모든 별" ? "전체 멤버" : g}</button>)}</div><button className="stats-refresh" onClick={onRefresh} disabled={loading || live.loading}><RefreshCw size={13} aria-hidden="true" />{loading || live.loading ? "확인 중…" : "정보 새로고침"}</button></div>
    {display === "board" ? <LiveBoard group={group} live={live} /> : <><div className="update-note" role="status" aria-live="polite"><span className="update-indicator" /><span>{failed ? "수치 조회 실패 · 이전 값 유지 · 자동 재시도 예정" : failingServices.length ? `${failingServices.map(p => providerNames[p]).join("·")} 조회 지연 · 5분 간격 재시도` : "구독자·팔로워 5분 간격 갱신"}<small>유튜브 구독자: 일부 자릿수 생략 · 미확인 수치 제외</small></span></div>
    {visibleGroups.map(key => {
      const info = groupInfo[key];
      const sectionMembers = members.filter(m => m.group === key);
      return <section className={`generation-section ${key === "졸업" ? "graduated-section" : ""}`} key={key} aria-labelledby={`generation-${key}`}><header className="generation-heading"><span className="generation-label">{key === "대표" ? "✧" : key === "졸업" ? "✦" : key}</span><div><h2 id={`generation-${key}`}>{info.title}</h2><p>{info.subtitle}</p></div><span className="generation-count">{sectionMembers.length}명</span><span className="generation-rule" /></header><div className="directory-grid">{sectionMembers.map(m => <article className="directory-card" key={m.id} style={{ "--star-color": m.color } as CSSProperties}>
        <button className="directory-profile" onClick={() => onSelect(m)} aria-label={`${m.name} 소개 열기`}><span className="directory-avatar" aria-hidden="true">✧</span><span className="directory-name"><strong>{m.name}</strong><small>{m.species}</small></span>{m.marksLabel && <span className="directory-oshi" role="img" aria-label={m.marksLabel}>{m.marks}</span>}<ChevronRight size={15} aria-hidden="true" /></button>
        <p className="directory-intro">{m.intro}</p>
        <LiveStatus memberId={m.id} live={live} />
        <SocialStats memberId={m.id} data={data} loading={loading} failed={failed} />
        <button className="directory-more" onClick={() => onSelect(m)}>이 별의 이야기 <ArrowUpRight size={12} aria-hidden="true" /></button>
      </article>)}</div></section>;
    })}</>}
    <details className="sync-guide"><summary><CircleHelp size={15} aria-hidden="true" /> 정보 안내</summary><div className="sync-guide-body">
      <p>공개 수치 기반 조회 · 멤버 로그인 및 팔로워 개인 명단 수집 없음</p>
      <p>구독자·팔로워: 5분 간격 갱신<br />방송 상태: 반영 지연 가능 · 최신 여부는 각 채널에서 확인<br />확인 시각: 한국 시간 기준 · 조회 지연 시 마지막 확인 정보 표시<br />아이리 칸나: 음악 채널 구독자 기준</p>
      <details className="channel-sources"><summary>채널 주소 출처</summary><ul>{members.map(m => <li key={m.id}><span>{m.name}</span>{accounts[m.id]?.sources.map((url, i) => <a href={url} key={url} target="_blank" rel="noopener noreferrer">출처{accounts[m.id].sources.length > 1 ? ` ${i + 1}` : ""} <ArrowUpRight size={10} aria-hidden="true" /></a>)}</li>)}</ul></details>
    </div></details>
  </section>;
}
