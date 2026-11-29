import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ArrowUpRight, CircleHelp, Moon, Sparkles, Sun, X } from "lucide-react";
import { groups, matchesGroup, members, type Member } from "../members";
import MemberDirectory, { SocialStats } from "./MemberDirectory";
import { useSocialStats } from "../useSocialStats";
import { useLiveStatus } from "../useLiveStatus";
import LiveStatus from "./LiveStatus";
import { advanceMeteor } from "../skyMotion";
import "./night.css";
import MusicLibrary from "./MusicLibrary";
import { useNightViewport } from "../useNightViewport";

function NightSky({ paused, group, onSelect }: { paused: boolean; group: string; onSelect: (member: Member) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const targets = useRef<(HTMLButtonElement | null)[]>([]);
  const pointer = useRef({ x: -1000, y: -1000, active: false });
  const focused = useRef<number | null>(null);
  const ripple = useRef({ x: 0, y: 0, start: -10 });
  const stopped = useRef(paused);
  useEffect(() => { stopped.current = paused; }, [paused]);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const sky = cv.parentElement!;
    const root = cv.closest(".stella-night")!;
    const header = root.querySelector<HTMLElement>(".night-header")!;
    const footer = root.querySelector<HTMLElement>(".night-footer")!;
    let w = 0, h = 0, frame = 0, last = 0, elapsed = 0;
    let skyLeft = 0, skyTop = 0;
    let seed = 7421;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const stars = Array.from({ length: 650 }, () => ({ x: random(), y: random(), radius: random() ** 3 * 1.5 + .2, alpha: random() * .55 + .12, phase: random() * 6.28 }));
    const dust = Array.from({ length: 1600 }, () => ({ x: random(), spread: (random() + random() + random() - 1.5) * .16, alpha: random() * .17, radius: random() * .7 + .15 }));
    const meteors = members.map((m, i) => ({ m, initialX: .12 + ((i * .277) % .81), initialY: .37 + ((i * .167) % .4), x: 0, y: 0, speed: 10 + random() * 13, length: 90 + random() * 90, tail: 0 }));
    // Decorative depth only: these never duplicate a member or create a hit target.
    const distantMeteors = Array.from({ length: 28 }, () => ({ initialX: .04 + random() * .92, initialY: .18 + random() * .67, x: 0, y: 0, speed: 12 + random() * 18, length: 55 + random() * 65, tail: 0, alpha: .35 + random() * .2 }));
    function resize() {
      // Use the actual menu and footer edges, not the browser's outer edges.
      const rootRect = root.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      const footerRect = footer.getBoundingClientRect();
      const left = headerRect.left - rootRect.left, top = headerRect.bottom - rootRect.top;
      const width = Math.max(1, headerRect.width);
      const visibleHeight = Number.parseFloat(getComputedStyle(root).getPropertyValue("--night-viewport-height")) || window.innerHeight;
      const bottom = Math.min(footerRect.top - rootRect.top, Math.max(visibleHeight, rootRect.width < 700 ? 560 : 740));
      const height = Math.max(1, bottom - top);
      if (w === width && h === height && skyLeft === left && skyTop === top) return;
      w = width; h = height; skyLeft = left; skyTop = top;
      Object.assign(sky.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px`, right: "auto", bottom: "auto" });
      pointer.current.active = false;
      const dpr = Math.min(devicePixelRatio || 1, 2); cv!.width = w * dpr; cv!.height = h * dpr; ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const meteor of meteors) {
        meteor.tail = meteor.length * (w < 600 ? .55 : 1);
        meteor.x = meteor.initialX * w;
        meteor.y = meteor.initialY * h;
      }
      for (const meteor of distantMeteors) {
        meteor.tail = meteor.length * (w < 600 ? .65 : 1);
        meteor.x = meteor.initialX * w;
        meteor.y = meteor.initialY * h;
      }
      for (const member of members) if (targets.current[member.id]) targets.current[member.id]!.style.visibility = "hidden";
    }
    resize();
    window.addEventListener("resize", resize);
    // Apply layout writes in the next frame, outside ResizeObserver delivery.
    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {
      if (!resizeFrame) resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; resize(); });
    });
    observer.observe(root); observer.observe(header); observer.observe(footer);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function draw(time: number) {
      const dt = last ? Math.min((time - last) / 1000, .05) : 0;
      last = time;
      const moving = !stopped.current && !motion.matches && !document.hidden;
      if (moving) elapsed += dt;
      ctx!.clearRect(0, 0, w, h);
      for (const s of stars) {
        ctx!.globalAlpha = s.alpha * (.75 + Math.sin(elapsed * .45 + s.phase) * .25);
        ctx!.fillStyle = "#d9defb";
        ctx!.beginPath(); ctx!.arc(s.x * w, s.y * h, s.radius, 0, Math.PI * 2); ctx!.fill();
        if (s.radius > 1.25) { ctx!.globalAlpha *= .25; ctx!.fillRect(s.x * w - 4, s.y * h, 8, .5); ctx!.fillRect(s.x * w, s.y * h - 4, .5, 8); }
      }
      for (const d of dust) { ctx!.globalAlpha = d.alpha; ctx!.fillStyle = "#b1a6d6"; ctx!.fillRect(d.x * w, (.92 - d.x * .51 + d.spread) * h, d.radius, d.radius); }
      for (let i = 0; i < (w < 700 ? 18 : 28); i++) {
        const meteor = distantMeteors[i];
        if (moving) advanceMeteor(meteor, dt, w, h, random);
        ctx!.globalAlpha = meteor.alpha;
        const gradient = ctx!.createLinearGradient(meteor.x, meteor.y, meteor.x + meteor.tail * .56, meteor.y - meteor.tail * .83);
        gradient.addColorStop(0, "#bfcbea99"); gradient.addColorStop(1, "#bfcbea00");
        ctx!.strokeStyle = gradient; ctx!.lineWidth = .8;
        ctx!.beginPath(); ctx!.moveTo(meteor.x, meteor.y); ctx!.lineTo(meteor.x + meteor.tail * .56, meteor.y - meteor.tail * .83); ctx!.stroke();
        ctx!.fillStyle = "#d8def0"; ctx!.beginPath(); ctx!.arc(meteor.x, meteor.y, 1.1, 0, Math.PI * 2); ctx!.fill();
      }
      ctx!.globalAlpha = 1;
      for (const meteor of meteors) {
        const el = targets.current[meteor.m.id];
        if (!matchesGroup(meteor.m, group)) { if (el) el.style.visibility = "hidden"; continue; }
        const distance = pointer.current.active ? Math.hypot(meteor.x - pointer.current.x, meteor.y - pointer.current.y) : Infinity;
        const held = focused.current === meteor.m.id || distance < 46;
        if (moving && !held) advanceMeteor(meteor, dt, w, h, random);
        const { x, y } = meteor;
        const brightest = meteor.m.id === 0;
        const trail = { x: meteor.tail * .56, y: -meteor.tail * .83 };
        const gradient = ctx!.createLinearGradient(x, y, x + trail.x, y + trail.y);
        gradient.addColorStop(0, meteor.m.color + (brightest ? "ff" : "c0")); gradient.addColorStop(.15, meteor.m.color + (brightest ? "90" : "45")); gradient.addColorStop(1, meteor.m.color + "00");
        ctx!.strokeStyle = gradient; ctx!.lineWidth = brightest ? 2 : 1.4;
        ctx!.beginPath(); ctx!.moveTo(x, y); ctx!.lineTo(x + trail.x, y + trail.y); ctx!.stroke();
        const glowRadius = brightest ? 28 : 16;
        const glow = ctx!.createRadialGradient(x, y, 0, x, y, glowRadius);
        glow.addColorStop(0, meteor.m.color + (brightest ? "d8" : "72")); glow.addColorStop(1, meteor.m.color + "00");
        ctx!.fillStyle = glow; ctx!.fillRect(x - glowRadius, y - glowRadius, glowRadius * 2, glowRadius * 2);
        ctx!.fillStyle = brightest ? "#ffffff" : "#fff4ff"; ctx!.beginPath(); ctx!.arc(x, y, brightest ? 3 : 2, 0, Math.PI * 2); ctx!.fill();
        if (el) { el.style.visibility = x >= 0 && x <= w && y >= 0 && y <= h ? "visible" : "hidden"; el.style.transform = `translate(${x - 32}px,${y - 32}px)`; }
      }
      const age = time / 1000 - ripple.current.start;
      if (age >= 0 && age < 1 && !motion.matches && !stopped.current) {
        ctx!.strokeStyle = `rgba(220,202,255,${(1 - age) * .65})`; ctx!.lineWidth = 1;
        ctx!.beginPath(); ctx!.arc(ripple.current.x, ripple.current.y, 10 + age * 85, 0, Math.PI * 2); ctx!.stroke();
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(resizeFrame); window.removeEventListener("resize", resize); observer.disconnect(); };
  }, [group]);
  return <div className="night-sky" onPointerMove={e => { const rect = e.currentTarget.getBoundingClientRect(); pointer.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true }; }} onPointerLeave={() => { pointer.current.active = false; }} onPointerDown={e => { const rect = e.currentTarget.getBoundingClientRect(); const x = e.clientX - rect.left, y = e.clientY - rect.top; pointer.current = { x, y, active: true }; ripple.current = { x, y, start: performance.now() / 1000 }; }} onPointerUp={e => { if (e.pointerType !== "mouse") pointer.current.active = false; }} onPointerCancel={() => { pointer.current.active = false; }}><canvas ref={canvas} aria-hidden="true" />{members.map(m => <button key={m.id} ref={el => { targets.current[m.id] = el; }} className="meteor-target" aria-label={`${m.name} 소개 열기`} onFocus={() => { focused.current = m.id; }} onBlur={() => { focused.current = null; }} onClick={() => onSelect(m)} style={{ "--star-color": m.color } as CSSProperties}><span className="meteor-ring" /><span className="meteor-label">{m.name}<small>{m.group}{m.group === "대표" ? "" : ` · ${m.unit}`}</small></span></button>)}</div>;
}

export default function Home() {
  const viewportRef = useNightViewport();
  const [dark, setDark] = useState(() => { try { return localStorage.getItem("stella-sky-theme") === "dark"; } catch { return false; } });
  useEffect(() => { try { localStorage.setItem("stella-sky-theme", dark ? "dark" : "default"); } catch { /* Theme still works without browser storage. */ } }, [dark]);
  const [params, setParams] = useSearchParams();
  const group = groups.includes(params.get("group") || "") ? params.get("group")! : "모든 별";
  const setGroup = (next: string) => setParams(previous => { const p = new URLSearchParams(previous); if (next === "모든 별") p.delete("group"); else p.set("group", next); return p; }, { replace: true });
  const [selected, setSelected] = useState<Member | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const view = location.pathname === "/music" ? "music" : params.get("view") === "members" ? "members" : "sky";
  const social = useSocialStats(view === "members" || !!selected);
  const live = useLiveStatus(view === "members" || !!selected);
  const setView = (next: "sky" | "members") => {
    if (view === "music") { navigate(next === "sky" ? "/" : "/?view=members"); return; }
    setParams(previous => { const p = new URLSearchParams(previous); if (next === "sky") p.delete("view"); else p.set("view", next); return p; });
  };
  const [help, setHelp] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!selected && !help) return;
    opener.current = document.activeElement as HTMLElement;
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setSelected(null); setHelp(false); }
      if (e.key === "Tab") {
        const els = dialog.current?.querySelectorAll<HTMLElement>('button, a[href], summary');
        if (!els?.length) return;
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); opener.current?.focus(); };
  }, [selected, help]);
  return <main ref={viewportRef} className={`stella-night ${view !== "sky" ? "is-list" : ""}`} data-theme={dark ? "dark" : "default"}>
    {view === "music" && <a className="music-skip" href="#music-tracklist">선곡 목록으로 건너뛰기</a>}
    <div className="night-atmosphere" aria-hidden="true" />
    <div inert={view !== "sky" || !!selected || help} aria-hidden={view !== "sky" || !!selected || help}><NightSky paused={!!selected || help || view !== "sky"} group={group} onSelect={setSelected} /></div>
    <header className="night-header">
      <button className="night-brand" onClick={() => setView("sky")} aria-label="스텔라의 밤 첫 화면"><span className="brand-star">✧<i>✦</i></span><span>스텔라의 밤<small>스텔라이브 비공식 팬사이트</small></span></button>
      <nav aria-label="주 메뉴"><Link aria-current={view === "sky" ? "page" : undefined} to={group === "모든 별" ? "/" : `/?group=${encodeURIComponent(group)}`}>은하수</Link><Link aria-current={view === "members" ? "page" : undefined} to={`/?view=members${group === "모든 별" ? "" : `&group=${encodeURIComponent(group)}`}`}>멤버들 <ArrowUpRight size={13} /></Link><Link aria-current={view === "music" ? "page" : undefined} to="/music">음악</Link></nav>
      <div className="night-actions"><button className="theme-toggle" aria-label="다크 배경" aria-pressed={dark} onClick={() => setDark(value => !value)}>{dark ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}<span>{dark ? "다크" : "기본"}</span></button><button className="about-night" aria-label="이 공간에 대해" onClick={() => setHelp(true)}><CircleHelp size={15} aria-hidden="true" /><span>이 공간에 대해</span></button></div>
    </header>

    {view === "sky" ? <>
      <section className="night-heading">
        <div className="heading-ornament" aria-hidden="true"><span />✧<span /></div>
        <h1>우리의 별이 흐르는 밤</h1>
        <p>서로 다른 빛이 모여, 하나의 밤하늘이 되도록.</p>
      </section>
      <div className="sky-caption"><span className="caption-line" /><span>저마다의 빛으로,<br />언제나 이 자리에.</span></div>
      <div className="sky-coordinate" aria-hidden="true"><span>✧</span> 오늘도 반짝이는 너에게</div>
      <section className="night-controls" aria-label="밤하늘 조작">
        <p className="interaction-hint"><span className="hint-star">✧</span> 별 선택으로 멤버 소개 · 마우스와 터치에 반응하는 별빛</p>
        <div className="control-dock"><div className="group-filters" role="group" aria-label="기수별 멤버 필터">{groups.map(g => <button key={g} onClick={() => setGroup(g)} aria-pressed={group === g}>{g === "모든 별" && <Sparkles size={14} />}{g}</button>)}</div></div>
        {group === "졸업" && <p className="sample-notice">함께했던 별의 기록</p>}
      </section>
    </> : view === "music" ? <MusicLibrary onBack={() => setView("sky")} onProfile={setSelected} /> : <MemberDirectory group={group} onGroup={setGroup} onBack={() => setView("sky")} onSelect={setSelected} {...social} live={live} onRefresh={() => { void social.refresh(); void live.refresh(); }} />}

    <footer className="night-footer"><span>팬의 마음으로 만든, 작은 우주.<span className="footer-disclaimer"> 스텔라이브 및 소속사와 무관한 비공식 팬사이트</span></span><div><nav className="official-links" aria-label="스텔라이브 공식 링크"><a href="https://stellive.me/" target="_blank" rel="noopener noreferrer" aria-label="공식 홈페이지, 새 창">공식 홈페이지<ArrowUpRight size={12} aria-hidden="true" /></a><a href="https://cafe.naver.com/tteokbokk1/" target="_blank" rel="noopener noreferrer" aria-label="팬카페, 새 창">팬카페<ArrowUpRight size={12} aria-hidden="true" /></a></nav></div></footer>

    {(selected || help) && (
      <div className="night-modal-backdrop" onClick={() => { setSelected(null); setHelp(false); }}>
        <section ref={dialog} className="night-modal" role="dialog" aria-modal="true" aria-labelledby="modal-heading" style={{ "--star-color": selected?.color || "#c6b2ff" } as CSSProperties} onClick={e => e.stopPropagation()}>
          <button ref={closeRef} className="modal-close" aria-label="닫기" onClick={() => { setSelected(null); setHelp(false); }}><X size={19} /></button>
          {selected ? <>
            <div className="profile-star" aria-hidden="true">✧<i>✦</i></div>
            <p className="profile-group">{selected.group}{selected.group === "대표" ? "" : ` · ${selected.unit}`}</p>
            <h2 id="modal-heading">{selected.name}</h2>
            <p className="profile-tagline">{selected.intro}</p>
            <div className="profile-social"><LiveStatus memberId={selected.id} live={live} /><SocialStats memberId={selected.id} {...social} /></div>
            <dl className="profile-facts">
              <div><dt>종족</dt><dd>{selected.species}{selected.speciesNote && <small className="species-note">{selected.speciesNote}</small>}</dd></div>
              {selected.marks && <div><dt>오시마크</dt><dd>{selected.marksLabel ? <span className="oshi-marks" role="img" aria-label={selected.marksLabel}>{selected.marks}</span> : selected.marks}</dd></div>}
              <div><dt>생일</dt><dd>{selected.birthday}</dd></div>
              {selected.fan && <div><dt>팬네임</dt><dd>{selected.fan}</dd></div>}
              {selected.height && <div><dt>설정 키</dt><dd>{selected.height}</dd></div>}
              {selected.age && <div><dt>설정 나이</dt><dd>{selected.age}</dd></div>}
              {selected.debut && <div><dt>데뷔</dt><dd>{selected.debut}</dd></div>}
              {selected.graduation && <div><dt>졸업</dt><dd>{selected.graduation}</dd></div>}
            </dl>
            <div className="profile-story"><h3>{selected.group === "대표" ? "소개" : "이 별의 이야기"}</h3><p>{selected.story}</p></div>
            {selected.palette && <p className="profile-palette"><span className="palette-dot" />{selected.palette}<small>일러스트 기반 색감 · 비공식 색상</small></p>}
            {selected.official && <a className="profile-official" href={selected.official} target="_blank" rel="noopener noreferrer">공식 프로필 보기 <ArrowUpRight size={15} aria-hidden="true" /></a>}
          </> : <>
            <Sparkles className="help-spark" size={30} />
            <h2 id="modal-heading">스텔라의 밤</h2>
            <p>스텔라이브 비공식 팬사이트</p>
            <ul><li>흐르는 별 선택: 멤버 소개</li><li>마우스·터치: 별 선택 및 빛의 파동</li><li>하단 메뉴: 기수별 필터</li><li>기기의 움직임 줄이기 설정: 은하수 움직임 정지</li><li>상단 기본·다크: 배경 전환</li></ul>
            <p className="help-note">스텔라이브 및 소속사와 무관한 팬 운영 공간<br />별의 색상은 화면 연출용 비공식 색상<br />배경음악 없음</p>
          </>}
        </section>
      </div>
    )}
  </main>;
}
