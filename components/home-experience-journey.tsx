"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarDays,
  List, MessagesSquare, MousePointer2, Star,
} from "lucide-react";
import { T } from "@/components/site-language";
import { getOptimizedUrl } from "@/lib/cloudinary/urls";
import type { Destination } from "@/lib/home-journey";
import { JourneyDialog, type JourneyPanel } from "./journey-dialog";
import JourneySpider from "./journey-spider";
import s from "./home-experience-journey.module.css";

type Props = { destinations: Destination[]; now: number };
const lanes = ["Events", "Mentoring", "Judging"] as const;
const icons = { Events: CalendarDays, Mentoring: MessagesSquare, Judging: Star };
const monthNames = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const yearOf = (month: number) => Math.floor(month / 12);
const describe = (item: Destination) =>
  [item.title, item.role, item.organizer, item.date].filter(Boolean).join(" · ");

function PanControls({ scroller, months }: { scroller: RefObject<HTMLDivElement | null>; months: number }) {
  const [edges, setEdges] = useState({ first: true, last: true });
  useEffect(() => {
    const rail = scroller.current!;
    function update() {
      const first = rail.scrollLeft < 1;
      const last = rail.scrollWidth - rail.clientWidth - rail.scrollLeft < 1;
      setEdges((old) => old.first === first && old.last === last ? old : { first, last });
    }
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    rail.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      rail.removeEventListener("scroll", update);
    };
  }, [scroller, months]);
  function pan(direction: number) {
    const rail = scroller.current!;
    const cell = rail.scrollWidth / months;
    rail.scrollBy({ left: direction * cell * Math.max(1, Math.floor(rail.clientWidth / cell) - 1),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  if (edges.first && edges.last) return null;
  return <div className={s.pan}>
    <button aria-label="Earlier months" disabled={edges.first} onClick={() => pan(-1)}><ArrowLeft size={17} /></button>
    <button aria-label="Later months" disabled={edges.last} onClick={() => pan(1)}><ArrowRight size={17} /></button>
  </div>;
}

function Marker({ group, open }: { group: Destination[]; open: (items: Destination[]) => void }) {
  const [item] = group;
  const label = group.map(describe).join(" / ");
  return (
    <button className={s.marker} aria-haspopup="dialog" aria-label={label} data-preview={label} onClick={() => open(group)}>
      {item.image ? <span className={s.poster}>
        <CalendarDays size={16} />
        <Image unoptimized width={88} height={88} alt="" draggable={false}
          src={getOptimizedUrl(item.image, 96, 96)} onError={(event) => { event.currentTarget.hidden = true; }} />
      </span> : item.lane === "Judging" ? <Star className={s.star} size={23} fill="currentColor" />
        : item.lane === "Events" ? <CalendarDays size={22} /> : <span className={s.dot} />}
      {group.length > 1 && <span className={s.count}>{group.length}</span>}
    </button>
  );
}

export default function HomeExperienceJourney({ destinations, now }: Props) {
  const [year, setYear] = useState<number | null>(null);
  const [panel, setPanel] = useState<JourneyPanel>();
  const scroller = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLSpanElement>(null);
  const starts = destinations.map((item) => item.start ?? (item.year ? item.year * 12 : now));
  const ends = destinations.map((item) => item.end ?? (item.year ? item.year * 12 + 11 : now));
  const first = Math.min(now, ...starts);
  const last = Math.max(now, ...ends);
  const years = Array.from({ length: yearOf(last) - yearOf(first) + 1 }, (_, i) => yearOf(first) + i);
  const start = year ? Math.max(first, year * 12) : first;
  const end = year ? Math.min(last, year * 12 + 11) : last;
  const months = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const visible = destinations.filter((item, i) => !year || (starts[i] <= end && ends[i] >= start));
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
    return { lane, groups, Icon: icons[lane] };
  }).filter(({ groups }) => groups.size > 0);
  const title = year ? `${year} milestones` : "Milestones";
  function open(group: Destination[]) {
    const [item] = group;
    setPanel(group.length === 1 ? { items: visible, initial: item, title } : {
      items: group, title: `${item.lane} · ${monthNames[item.start! % 12]} ${item.year}`,
    });
  }
  const style = { "--months": months.length, "--jobs": Math.max(1, jobs.length) } as CSSProperties;
  return (
    <section id="journey" aria-labelledby="journey-title" className={s.journey}>
      <div className={s.top}>
        <span>03 / The journey</span><i />
        {visible.length > 0 && <button aria-haspopup="dialog" onClick={() => setPanel({ items: visible, title })}><List size={16} /> View list</button>}
      </div>
      <div className={s.heading}>
        <h2 id="journey-title" className="display"><T>Shipping software.</T>{" "}<em><T>Building community.</T></em></h2>
        {years.length > 1 && <div className={s.years} role="group" aria-label="Timeline year">
          {[null, ...years].map((value) => <button key={value ?? "all"} aria-pressed={year === value}
            onClick={() => setYear(value)}>{value ?? "All years"}</button>)}
        </div>}
      </div>
      {destinations.length > 0 && <>
        <div className={s.chart} style={style}>
          <div className={s.labels} aria-hidden="true">
            <div className={s.workLabel}><BriefcaseBusiness />Experience</div>
            {tracks.map(({ lane, Icon }) => <div key={lane}><Icon />{lane}</div>)}
          </div>
          <div ref={scroller} className={s.scroller} role="region" aria-label="Journey by month" tabIndex={0}>
            <div key={year ?? "all"} className={s.plot}>
              <div className={s.ruler} aria-hidden="true">
                {months.map((month, i) => <div key={month} data-major={i === 0 || month % 12 === 0}>
                  {monthNames[month % 12]}
                </div>)}
              </div>
              <div className={s.yearBands} aria-hidden="true">
                {(year ? [year] : years).map((value) => <div key={value} style={{
                  gridColumn: `${Math.max(start, value * 12) - start + 1} / ${Math.min(end + 1, (value + 1) * 12) - start + 1}`,
                }}><b>{value}</b></div>)}
              </div>
              <div className={s.jobs}>
                {jobs.map((job) => {
                  const from = Math.max(job.start!, start) - start;
                  const to = Math.min(job.end!, end) - start + 1;
                  return <div className={s.row} key={job.id}>
                    <button className={s.bar} aria-haspopup="dialog" data-current={job.current} aria-label={describe(job)} data-preview={describe(job)}
                      style={{ gridColumn: `${from + 1} / ${to + 1}` }} onClick={() => open([job])}>
                      <span><b>{job.title}</b><small>{job.role}</small></span>
                      {job.current && end >= now && <strong>Now</strong>}
                    </button>
                  </div>;
                })}
              </div>
              {tracks.map(({ lane, groups }) => <div key={lane} className={s.row} role="group" aria-label={lane}>
                {[...groups].map(([month, group]) => <div className={s.stop} key={month} style={{ gridColumn: month - start + 1 }}>
                  <Marker group={group} open={open} />
                </div>)}
              </div>)}
              <JourneySpider scroller={scroller} preview={preview} months={months.length} />
            </div>
          </div>
        </div>
        <div className={s.hint}><MousePointer2 size={15} />
          <span ref={preview} />
          <span className={s.desktop}>Move along the timeline · Select a milestone</span>
          <span className={s.mobile}>Swipe or tap a milestone</span>
          <PanControls scroller={scroller} months={months.length} />
        </div>
      </>}
      <div className={s.footer}>
        {undated.map((item) => <button key={item.id} onClick={() => open([item])}>
          {item.year ? `Also in ${item.year}` : "More milestones"} <b>{item.title}</b> · {item.role} <ArrowUpRight size={14} />
        </button>)}
        <Link href="/about" className={s.more}><T>More About Me</T> <ArrowUpRight size={16} /></Link>
      </div>
      {panel && <JourneyDialog {...panel} dismiss={() => setPanel(undefined)} />}
    </section>
  );
}
