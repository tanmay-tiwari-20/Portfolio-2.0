"use client";

import Image from "next/image";
import Link from "next/link";
import {
  memo, useCallback, useEffect, useLayoutEffect, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, List, MousePointerClick } from "lucide-react";
import { T } from "@/components/site-language";
import type { Destination } from "@/lib/home-journey";
import { JourneyDialog, JourneyIcon, type JourneyPanel } from "./journey-dialog";
import JourneyGlyph from "./journey-glyph";
import JourneySpider from "./journey-spider";
import s from "./home-experience-journey.module.css";
import section from "./home-section-title.module.css";

type Props = { destinations: Destination[]; now: number; hackshastraLogo: string };
type Preview = { anchor: HTMLButtonElement; item: Destination; pointerX?: number };
const lanes = ["Projects", "Events", "Mentoring", "Judging"] as const;
const monthNames = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const yearOf = (month: number) => Math.floor(month / 12);

function MiniMetro() {
  const train = useRef<SVGSVGElement>(null);
  function ride() {
    const svg = train.current;
    if (!svg || svg.getAnimations().length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    svg.animate([
      { transform: "translateX(0)", easing: "ease-in" },
      { transform: "translateX(125%)", offset: 0.48 },
      { transform: "translateX(-125%)", offset: 0.48, easing: "ease-out" },
      { transform: "translateX(0)" },
    ], 1100);
  }
  return <button type="button" className={s.metro} aria-label="Animate the metro" onClick={ride}
    onPointerEnter={(event) => { if (event.pointerType === "mouse") ride(); }}>
    <svg ref={train} aria-hidden="true" viewBox="0 0 88 21" fill="currentColor">
      <path d="M2 17Q0 17 1 14L5 6Q6 4 10 4H41V17ZM44 4H77Q81 4 83 8L87 14Q88 17 85 17H44Z" />
      <path d="M12 4V2H29V4M56 4V2H73V4M7 17H15V19H7ZM29 17H37V19H29ZM48 17H56V19H48ZM73 17H81V19H73Z" />
      <path fill="var(--theme-dark-950)" d="M7 7H12V12H5ZM15 7H21V12H15ZM23 7H29V12H23ZM32 7H38V16H32ZM47 7H53V16H47ZM56 7H62V12H56ZM64 7H70V12H64ZM73 7H79L82 12H73Z" />
    </svg>
  </button>;
}

function LaneLabel({ lane, style }: { lane: Destination["lane"]; style?: CSSProperties }) {
  return <div className={s.laneLabel} style={style}><JourneyGlyph lane={lane} />{lane}</div>;
}

function MilestonePreview({ preview, enter, leave }: { preview: Preview; enter: () => void; leave: () => void }) {
  const tooltip = useRef<HTMLDivElement>(null);
  const { anchor, item, pointerX } = preview;

  useLayoutEffect(() => {
    const tip = tooltip.current!;
    const rail = anchor.closest('[role="region"]');
    const target = anchor.closest(`.${s.stack}`) ?? anchor;
    // The experience bars can span the whole rail. Keep the pointer on the
    // hovered month, while keyboard previews stay centered on the visible bar.
    let monthX = item.lane === "Experience" ? pointerX : undefined;
    function position() {
      // Keep the preview outside the stack so sibling buttons stay reachable.
      const rect = target.getBoundingClientRect();
      const visible = rail?.getBoundingClientRect();
      const left = Math.max(rect.left, visible?.left ?? 0);
      const right = Math.min(rect.right, visible?.right ?? window.innerWidth);
      const width = tip.offsetWidth;
      const height = tip.offsetHeight;
      const above = rect.top >= height + 12 || rect.top > window.innerHeight - rect.bottom;
      const center = monthX === undefined ? (left + right) / 2 : Math.max(left, Math.min(right, monthX));
      const x = Math.max(10, Math.min(window.innerWidth - width - 10, center - width / 2));
      const y = Math.max(4, Math.min(window.innerHeight - height - 4, above ? rect.top - height : rect.bottom));
      const side = above ? "above" : "below";
      if (tip.dataset.side !== side) tip.dataset.side = side;
      tip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      tip.style.setProperty("--pointer", `${Math.max(22, Math.min(width - 22, center - x))}px`);
      tip.style.visibility = right > left && rect.bottom > 0 && rect.top < window.innerHeight ? "visible" : "hidden";
    }
    let frame = 0;
    function queue() {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; position(); });
    }
    function follow(event: PointerEvent) {
      monthX = event.clientX;
      queue();
    }
    position();
    anchor.setAttribute("data-preview", "");
    if (monthX !== undefined) anchor.addEventListener("pointermove", follow);
    if (pointerX === undefined) window.addEventListener("scroll", queue, { capture: true, passive: true });
    window.addEventListener("resize", queue);
    return () => {
      anchor.removeAttribute("data-preview");
      anchor.removeEventListener("pointermove", follow);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue, true);
      window.removeEventListener("resize", queue);
    };
  }, [anchor, item, pointerX]);

  // The button already exposes the preview text to assistive technology.
  return createPortal(
    <div ref={tooltip} className={s.tooltip} aria-hidden="true"
      onPointerEnter={enter} onPointerLeave={leave}>
      <div className={s.tipCard}>
        <div className={s.tipDate}>
          <span><JourneyGlyph lane={item.lane} size={19} />{item.lane}</span>
          {item.date && <span>{item.date}</span>}
        </div>
        <div className={s.tipIdentity}>
          {item.image && <JourneyIcon item={item} className={s.symbol} />}
          <div>
            <b>{item.title}</b>
            {item.role && item.role !== "Project" && <p>{item.role}</p>}
          </div>
        </div>
      </div>
    </div>, document.body,
  );
}

export default function HomeExperienceJourney(props: Props) {
  const [preview, setPreview] = useState<Preview>();
  const activeFocus = useRef<Preview>(undefined);
  const hovered = useRef<HTMLButtonElement>(null);
  const delay = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cancelDelay = useCallback(() => clearTimeout(delay.current), []);

  const dismissHover = useCallback(function dismissHover() {
    cancelDelay();
    window.removeEventListener("scroll", dismissHover, true);
    hovered.current = null;
    setPreview(activeFocus.current);
  }, [cancelDelay]);

  const clearPreview = useCallback(() => {
    activeFocus.current = undefined;
    dismissHover();
  }, [dismissHover]);

  const scheduleHide = useCallback(() => {
    cancelDelay();
    hovered.current = null;
    delay.current = setTimeout(dismissHover, 150);
  }, [cancelDelay, dismissHover]);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") clearPreview();
    }
    document.addEventListener("keydown", escape);
    return () => {
      cancelDelay();
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", dismissHover, true);
    };
  }, [cancelDelay, clearPreview, dismissHover]);

  const previewProps = useCallback((item: Destination): ButtonHTMLAttributes<HTMLButtonElement> => ({
    // Scrolling can fire pointerenter on every milestone under a stationary cursor.
    // Require actual motion and cancel even a pending preview if scrolling continues.
    onPointerMove(event) {
      const anchor = event.currentTarget;
      if (event.pointerType === "touch" || event.buttons || hovered.current === anchor) return;
      cancelDelay();
      hovered.current = anchor;
      window.addEventListener("scroll", dismissHover, { capture: true, passive: true });
      const pointerX = event.clientX;
      delay.current = setTimeout(() => setPreview({ anchor, item, pointerX }), 70);
    },
    onPointerLeave() {
      if (hovered.current) scheduleHide();
    },
    onFocus(event) {
      if (!event.currentTarget.matches(":focus-visible")) return;
      activeFocus.current = { anchor: event.currentTarget, item };
      dismissHover();
    },
    onBlur() {
      activeFocus.current = undefined;
      scheduleHide();
    },
  }), [cancelDelay, dismissHover, scheduleHide]);

  return <>
    <Timeline {...props} previewProps={previewProps} clearPreview={clearPreview} />
    {preview && <MilestonePreview key={preview.item.id} preview={preview} enter={cancelDelay} leave={scheduleHide} />}
  </>;
}

function MonthNavigation({ scroller, months, clearPreview }: {
  scroller: RefObject<HTMLDivElement | null>;
  months: number;
  clearPreview: () => void;
}) {
  const [edges, setEdges] = useState({ first: true, last: true });

  useEffect(() => {
    const rail = scroller.current;
    if (!rail) return;
    const update = () => {
      const first = rail.scrollLeft < 1;
      const last = rail.scrollWidth - rail.clientWidth - rail.scrollLeft < 1;
      setEdges((old) => old.first === first && old.last === last ? old : { first, last });
    };
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    if (rail.firstElementChild) observer.observe(rail.firstElementChild);
    rail.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); rail.removeEventListener("scroll", update); };
  }, [scroller]);

  function pan(direction: number) {
    const rail = scroller.current;
    if (!rail) return;
    clearPreview();
    const cell = rail.scrollWidth / months;
    rail.scrollBy({ left: direction * cell * Math.max(1, Math.floor(rail.clientWidth / cell) - 1),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  if (edges.first && edges.last) return null;
  return <div className={s.pan}>
    <button type="button" aria-label="Earlier months" disabled={edges.first} onClick={() => pan(-1)}><ArrowLeft size={17} /></button>
    <button type="button" aria-label="Later months" disabled={edges.last} onClick={() => pan(1)}><ArrowRight size={17} /></button>
  </div>;
}

// Keep the grid and its images mounted without re-rendering them on each preview.
const Timeline = memo(function Timeline({ destinations, now, hackshastraLogo, previewProps, clearPreview }: Props & {
  previewProps: (item: Destination) => ButtonHTMLAttributes<HTMLButtonElement>;
  clearPreview: () => void;
}) {
  const [year, setYear] = useState<number | null>(null);
  const [panel, setPanel] = useState<JourneyPanel>();
  const scroller = useRef<HTMLDivElement>(null);
  const starts = destinations.map((item) => item.start ?? (item.year ? item.year * 12 : now));
  const ends = destinations.map((item) => item.end ?? (item.year ? item.year * 12 + 11 : now));
  const first = Math.min(now, ...starts);
  const last = Math.max(now, ...ends);
  const years = Array.from({ length: yearOf(last) - yearOf(first) + 1 }, (_, i) => yearOf(first) + i);
  const start = year === null ? first : Math.max(first, year * 12);
  const end = year === null ? last : Math.min(last, year * 12 + 11);
  const months = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const visible = destinations.filter((item, i) => year === null || (starts[i] <= end && ends[i] >= start)).map((item) => {
    if (item.lane !== "Experience" || item.image) return item;
    if (item.title === "HackShastra") return { ...item, image: hackshastraLogo };
    if (item.title === "DevNDez") return { ...item, image: "/hero/devndez.webp" };
    return item;
  });
  const jobs = visible.filter((item) => item.lane === "Experience" && item.start !== undefined);
  const undated = visible.filter((item) => item.start === undefined);
  const tracks = lanes.map((lane) => {
    const groups = new Map<number, Destination[]>();
    for (const item of visible) {
      if (item.lane !== lane || item.start === undefined) continue;
      const group = groups.get(item.start) ?? [];
      group.push(item);
      groups.set(item.start, group);
    }
    const depth = Math.max(0, ...Array.from(groups.values(), (group) => group.length));
    return { lane, groups, depth, style: { "--extra": depth - 1 } as CSSProperties };
  }).filter(({ groups }) => groups.size > 0);
  const title = year === null ? "All milestones" : `${year} milestones`;

  function selectYear(value: number | null) {
    clearPreview();
    scroller.current?.scrollTo(0, 0);
    setYear(value);
  }

  function milestoneProps(item: Destination) {
    return {
      type: "button" as const,
      "aria-haspopup": "dialog" as const,
      "aria-label": [item.title, item.role, item.organizer, item.date].filter(Boolean).join(" · "),
      ...(!panel && previewProps(item)),
      onClick: () => {
        clearPreview();
        setPanel({ items: visible, initial: item, title });
      },
    };
  }

  const rows = tracks.reduce((sum, track) => sum + track.depth, jobs.length);
  const style = { "--months": months.length, "--rows": Math.max(1, rows) } as CSSProperties;
  return (
    <section id="journey" aria-labelledby="journey-title" className={s.journey}>
      <header className={s.heading}>
        <div className={s.titleGroup}>
          <h2 id="journey-title" className={section.title}><T>The</T>{" "}<span><T>Journey</T></span></h2>
          <MiniMetro />
        </div>
        {years.length > 1 && <div className={s.years} role="group" aria-label="Timeline year">
          {[null, ...years].map((value) => <button key={value ?? "all"} type="button" aria-pressed={year === value}
            onClick={() => selectYear(value)}>{value ?? "All years"}</button>)}
        </div>}
        {visible.length > 0 && <button type="button" className={s.listButton} aria-haspopup="dialog" onClick={() => {
          clearPreview(); setPanel({ items: visible, title });
        }}><List size={16} aria-hidden="true" /> View list</button>}
      </header>
      {destinations.length > 0 && <>
        <div className={s.chart} style={style}>
          <div className={s.labels} aria-hidden="true">
            <span className={s.index}>{visible.length} milestones</span>
            {jobs.length > 0 && <div className={s.workLabel} style={{ "--jobs": jobs.length } as CSSProperties}>
              <LaneLabel lane="Experience" />
            </div>}
            {tracks.map(({ lane, style }) => <LaneLabel key={lane} lane={lane} style={style} />)}
          </div>
          <div ref={scroller} className={s.scroller} role="region" aria-label="Journey by month" tabIndex={0} data-lenis-prevent-horizontal>
            <div key={year ?? "all"} className={s.plot}>
              <div className={s.ruler} aria-hidden="true">
                {months.map((month, i) => <div key={month} data-major={i === 0 || month % 12 === 0}>{monthNames[month % 12]}</div>)}
              </div>
              <div className={s.yearBands} aria-hidden="true">
                {(year === null ? years : [year]).map((value) => <div key={value} style={{
                  gridColumn: `${Math.max(start, value * 12) - start + 1} / ${Math.min(end + 1, (value + 1) * 12) - start + 1}`,
                }}><b>{value}</b></div>)}
              </div>
              {jobs.length > 0 && <div role="group" aria-label="Experience">
                {jobs.map((job) => {
                  const from = Math.max(job.start!, start) - start;
                  const to = Math.min(job.end!, end) - start + 1;
                  return <div className={`${s.row} ${s.jobRow}`} key={job.id}>
                    <button {...milestoneProps(job)} className={s.bar} data-current={Boolean(job.current)}
                      style={{ gridColumn: `${from + 1} / ${to + 1}` }}>
                      <span className={s.jobLabel}>
                        {job.image && <Image src={job.image} unoptimized width={34} height={34} alt="" draggable={false}
                          data-company={job.title} onError={(event) => { event.currentTarget.hidden = true; }} />}
                        <b>{job.title}</b><small>{job.role}</small>
                      </span>
                      {job.current && end >= now && <strong>Now</strong>}
                    </button>
                  </div>;
                })}
              </div>}
              {tracks.map(({ lane, groups, style }) => (
                <div key={lane} className={s.row} style={style} role="group" aria-label={lane}>
                  {[...groups].map(([month, group]) => (
                    <div key={month} className={s.stack} style={{ gridColumn: month - start + 1 }}>
                      {group.map((item) => (
                        <button key={item.id} {...milestoneProps(item)} className={s.marker}>
                          <JourneyIcon item={item} className={s.icon} />
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
              <JourneySpider scroller={scroller} clearPreview={clearPreview} />
            </div>
          </div>
        </div>
        <div className={s.footer}>
          <div className={s.hint}><MousePointerClick size={18} aria-hidden="true" />
            <span className={s.desktop}>Hover to preview · Click for details</span>
            <span className={s.mobile}>Swipe or tap a milestone</span>
          </div>
          {undated.length > 0 && <button type="button" className={s.listButton} aria-haspopup="dialog" onClick={() => {
            clearPreview(); setPanel({ items: undated, title: "Milestones without a month" });
          }}>No month ({undated.length})</button>}
          <MonthNavigation key={year ?? "all"} scroller={scroller} months={months.length} clearPreview={clearPreview} />
          <Link href="/about" className={s.more}><T>More About Me</T> <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </>}
      {panel && <JourneyDialog {...panel} dismiss={() => setPanel(undefined)} />}
    </section>
  );
});
