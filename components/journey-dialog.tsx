"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, List, MapPin, Users, X } from "lucide-react";
import { getOptimizedUrl } from "@/lib/cloudinary/urls";
import type { Destination } from "@/lib/home-journey";
import JourneyGlyph from "./journey-glyph";
import s from "./home-experience-journey.module.css";

export function JourneyIcon({ item, className, detail = false }: { item: Destination; className: string; detail?: boolean }) {
  const size = detail ? 480 : 112;
  const company = item.lane === "Experience" ? item.title : undefined;
  return <span className={className} aria-hidden={!detail}>
    <JourneyGlyph lane={item.lane} size={detail ? 54 : 24} />
    {item.image && <Image key={item.image} unoptimized width={size} height={size} draggable={false}
      data-company={company} alt={detail ? item.imageAlt || item.title : ""}
      src={company ? item.image : getOptimizedUrl(item.image, size, detail ? undefined : size)}
      onLoad={(event) => { event.currentTarget.dataset.loaded = ""; }}
      onError={(event) => { event.currentTarget.hidden = true; }} />}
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
        <div className={s.toolbar}>
          {item ? <button className={s.listButton} onClick={() => setItem(undefined)}><List size={17} /> View list</button>
            : <h3 id="journey-detail-title">{title} <span>{items.length}</span></h3>}
          <button className={s.close} aria-label="Close journey details" onClick={() => dialog.current?.close()}><X size={19} /></button>
        </div>
        <div ref={content} className={s.content}>
          {item ? (
            <article key={item.id} className={s.detail}>
              <div className={s.identity}>
                <div>
                  {item.date && <p className={s.date}>{item.date}</p>}
                  <h3 tabIndex={-1} id="journey-detail-title">{item.title}</h3>
                  <strong><JourneyGlyph lane={item.lane} size={23} />{item.role || item.lane}</strong>
                </div>
                {item.image && <JourneyIcon item={item} className={s.artwork} detail />}
              </div>
              {(item.organizer || item.place) && <div className={s.meta}>
                {item.organizer && <p><Users size={16} />{item.organizer}</p>}
                {item.place && item.place !== item.organizer && <p><MapPin size={16} />{item.place}</p>}
              </div>}
              {item.description && <p className={s.description}>{item.description}</p>}
              {item.achievements?.length ? <ul>{item.achievements.map((line) => <li key={line}>{line}</li>)}</ul> : null}
              {item.link && (item.link.href.startsWith("/") ? (
                <Link className={s.action} href={item.link.href} onNavigate={() => dialog.current?.close()}>
                  {item.link.label} <ArrowUpRight size={17} />
                </Link>
              ) : (
                <a className={s.action} href={item.link.href} target="_blank" rel="noopener noreferrer">
                  {item.link.label} <ArrowUpRight size={17} />
                </a>
              ))}
            </article>
          ) : items.map((entry) => (
            <button className={s.entry} key={entry.id} onClick={() => setItem(entry)}>
              <JourneyIcon item={entry} className={s.symbol} />
              <span><b>{entry.title}</b><small>{entry.role || entry.lane}</small></span>
              <span className={s.entryDate}>{entry.date}</span>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
        {item && items.length > 1 && <div className={s.controls}>
          <button disabled={index === 0} onClick={() => setItem(items[index - 1])}><ArrowLeft size={16} /> Previous</button>
          <span className={s.progress} aria-live="polite" aria-atomic="true">
            <b>{index + 1}</b> / {items.length}
            <span aria-hidden="true"><i style={{ width: `${(index + 1) / items.length * 100}%` }} /></span>
          </span>
          <button disabled={index === items.length - 1} onClick={() => setItem(items[index + 1])}>Next <ArrowRight size={16} /></button>
        </div>}
      </div>
    </dialog>
  );
}
