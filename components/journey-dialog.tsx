"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarDays,
  ChevronRight, CodeXml, List, MapPin, MessagesSquare, Star, Users, X,
} from "lucide-react";
import { getOptimizedUrl } from "@/lib/cloudinary/urls";
import type { Destination } from "@/lib/home-journey";
import s from "./home-experience-journey.module.css";

export const journeyIcons = { Experience: BriefcaseBusiness, Projects: CodeXml, Events: CalendarDays, Mentoring: MessagesSquare, Judging: Star };

export function JourneyIcon({ item, className }: { item: Destination; className: string }) {
  const Icon = journeyIcons[item.lane];
  return <span className={className} aria-hidden="true">
    <Icon size={19} fill={item.lane === "Judging" ? "currentColor" : "none"} />
    {item.image && <Image key={item.image} unoptimized width={112} height={112} alt="" draggable={false}
      src={getOptimizedUrl(item.image, 112, 112)} onError={(event) => { event.currentTarget.hidden = true; }} />}
  </span>;
}

export function EventExperience({ items, className }: { items: Destination[]; className: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      View all {items.length} events <List size={18} />
    </button>
    {open && <JourneyDialog items={items} title="Event experience" dismiss={() => setOpen(false)} />}
  </>;
}

export type JourneyPanel = { items: Destination[]; initial?: Destination; title?: string };

export function JourneyDialog({ items, initial, title = "Milestones", dismiss }: JourneyPanel & { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [item, setItem] = useState(initial);
  const index = item ? items.indexOf(item) : -1;
  const previous = useRef(-1);
  const Icon = item && journeyIcons[item.lane];

  useEffect(() => {
    const panel = dialog.current!;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    panel.showModal();
    root.style.overflow = "hidden";
    return () => {
      panel.close();
      root.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    const body = content.current!;
    if (index >= 0) {
      body.scrollTop = 0;
      previous.current = index;
      body.querySelector("h3")?.focus({ preventScroll: true });
    } else if (previous.current >= 0) {
      const entry = body.querySelectorAll("button")[previous.current];
      entry.focus({ preventScroll: true });
      entry.scrollIntoView({ block: "nearest" });
    }
  }, [index]);

  return (
    <dialog ref={dialog} className={s.dialog} data-lenis-prevent
      aria-labelledby="journey-detail-title"
      onClose={(event) => { if (!event.currentTarget.open) dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={s.sheet}>
        <div className={s.controls}>
          {item ? <button onClick={() => setItem(undefined)}><List size={17} /> View list</button>
            : <span>The journey / {items.length} {items.length === 1 ? "entry" : "entries"}</span>}
          <button className={s.close} aria-label="Close journey details" onClick={() => dialog.current?.close()}><X size={19} /></button>
        </div>
        <div ref={content} className={s.content}>
          {item ? (
            <article key={item.id} className={s.detail}>
              <div className={s.identity}>
                <div>
                  <p className={s.date}>{item.date}</p>
                  <h3 tabIndex={-1} id="journey-detail-title">{item.title}</h3>
                  {item.role && <strong>{Icon && <Icon size={16} />}{item.role}</strong>}
                </div>
                {item.image && <Image unoptimized width={240} height={240}
                  src={getOptimizedUrl(item.image, 480)} alt={item.imageAlt || item.title}
                  onError={(event) => { event.currentTarget.hidden = true; }} />}
              </div>
              {item.organizer && <p className={s.meta}><Users size={16} />{item.organizer}</p>}
              {item.place && item.place !== item.organizer && <p className={s.meta}><MapPin size={16} />{item.place}</p>}
               {item.description && <p className={s.description}>{item.description}</p>}
              {item.achievements?.length ? <ul>{item.achievements.map((line) => <li key={line}>{line}</li>)}</ul> : null}
               {item.link && (item.link.href.startsWith("/") ? (
                 <Link className={s.more} href={item.link.href} onNavigate={() => dialog.current?.close()}>
                   {item.link.label} <ArrowUpRight size={16} />
                 </Link>
               ) : (
                 <a className={s.more} href={item.link.href} target="_blank" rel="noopener noreferrer">
                   {item.link.label} <ArrowUpRight size={16} />
                 </a>
               ))}
            </article>
          ) : <>
            <h3 id="journey-detail-title">{title}</h3>
            {items.map((entry) => (
              <button className={s.entry} key={entry.id} onClick={() => setItem(entry)}>
                <JourneyIcon item={entry} className={s.symbol} />
                <span><b>{entry.title}</b><small>{[entry.role, entry.date].filter(Boolean).join(" · ")}</small></span>
                <ChevronRight size={17} />
              </button>
            ))}
          </>}
        </div>
        {item && items.length > 1 && <div className={s.controls}>
          <button disabled={index === 0} onClick={() => setItem(items[index - 1])}><ArrowLeft size={16} /> Previous</button>
          <span aria-live="polite">{index + 1} / {items.length}</span>
          <button disabled={index === items.length - 1} onClick={() => setItem(items[index + 1])}>Next <ArrowRight size={16} /></button>
        </div>}
      </div>
    </dialog>
  );
}
