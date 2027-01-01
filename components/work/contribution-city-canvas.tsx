"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSiteLanguage } from "../site-language";
import { translate } from "@/lib/site-copy";
import { RotateCcw } from "lucide-react";
import {
  CITY_DURATION,
  computeContributionStats,
  createCityLayout,
  drawCity,
  getBuildingGeometry,
  getPeakAnnotation,
  hitTestCity,
  type CityFilter,
  type CityLayout,
} from "@/lib/contribution-city";
import type { ContributionData } from "@/lib/github-contributions";
import styles from "./contribution-city.module.css";

const LEVEL_LABEL: Record<string, string> = {
  NONE: "Quiet day",
  FIRST_QUARTILE: "Light",
  SECOND_QUARTILE: "Steady",
  THIRD_QUARTILE: "High",
  FOURTH_QUARTILE: "Peak",
};

export function CityT({ children }: { children: string }) {
  const language = useSiteLanguage();
  return translate(children, language === "hi-Latn" ? "en" : language);
}

const localDate = (value: string, language: string) =>
  new Intl.DateTimeFormat(
    language === "en" || language === "hi-Latn" ? "en-GB" : language,
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    },
  ).format(new Date(`${value}T00:00:00Z`));

export default function ContributionCityCanvas({
  data,
  children,
}: {
  data: ContributionData;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const siteLanguage = useSiteLanguage();
  const language = siteLanguage === "hi-Latn" ? "en" : siteLanguage;
  const formatDate = useCallback(
    (value: string) => localDate(value, language),
    [language],
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const peak = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLParagraphElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);
  const driver = useRef<{
    replay: () => void;
    selectDate: (date: string) => void;
    setFilter: (filter: CityFilter) => void;
  } | null>(null);
  const [filter, setFilter] = useState<CityFilter>("all");
  const stats = useMemo(() => computeContributionStats(data), [data]);
  const districts = createCityLayout(data, 350, 560).districts;

  const filterSets = useMemo(() => {
    const peakSet = new Set<number>();
    data.days.forEach((day, index) => {
      if (
        day.contributionLevel === "THIRD_QUARTILE" ||
        day.contributionLevel === "FOURTH_QUARTILE"
      ) {
        peakSet.add(index);
      }
    });
    const streakSet = new Set<number>(stats.longestStreakIndices);
    const monthSets = new Map<string, Set<number>>();
    for (const month of stats.monthlyTotals) {
      monthSets.set(month.key, new Set<number>(month.indices));
    }
    return { peakSet, streakSet, monthSets };
  }, [data.days, stats.longestStreakIndices, stats.monthlyTotals]);

  useEffect(() => {
    const host = root.current;
    const surface = canvas.current;
    if (!host || !surface) return;
    if (!("IntersectionObserver" in window) || !("ResizeObserver" in window))
      return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = surface.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) return;
    // Arm the reveal before scrolling into view; SSR stays visible without JS.
    host.dataset.canvasArmed = "true";
    const context = ctx;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let layout: CityLayout | null = null;
    let frame = 0;
    let elapsed = 0;
    let lastTime: number | null = null;
    let visible = false;
    let started = false;
    let transitionPaused = false;
    let disposed = false;
    let failed = false;
    let dirty = true;
    let selected: number | null = null;
    let pinned: number | null = null;
    let activeFilter: CityFilter = "all";
    let keyboardIndex = data.maxDay
      ? data.days.findIndex((day) => day.date === data.maxDay?.date)
      : 0;

    const count = data.days.length;
    const animState = {
      scales: new Float32Array(count).fill(1),
      lifts: new Float32Array(count).fill(0),
      alphas: new Float32Array(count).fill(1),
    };

    const covered = () =>
      transitionPaused ||
      Boolean(document.documentElement.dataset.spiderTransition) ||
      document.documentElement.classList.contains("portfolio-transitioning") ||
      document.documentElement.classList.contains("portfolio-loading");
    const canDraw = () =>
      visible && !document.hidden && !covered() && !disposed && !failed;
    const time = () => (reduced.matches ? Infinity : elapsed);

    const highlighted = (): ReadonlySet<number> | null => {
      if (activeFilter === "peak") return filterSets.peakSet;
      if (activeFilter === "streak") return filterSets.streakSet;
      if (activeFilter.startsWith("month:")) {
        return filterSets.monthSets.get(activeFilter.slice(6)) ?? null;
      }
      return null;
    };

    function stepAnimation(dtMs: number): boolean {
      const filterSet = highlighted();
      const instant = reduced.matches || dtMs <= 0;
      const blend = instant ? 1 : 1 - Math.exp(-Math.min(dtMs, 64) / 90);
      let animating = false;
      for (let i = 0; i < count; i++) {
        const isSelected = i === selected;
        const isMuted =
          filterSet !== null && !filterSet.has(i) && !isSelected;
        const targetScale = isMuted ? 0.16 : 1;
        const targetLift = isSelected ? 4 : 0;
        const targetAlpha = isMuted ? 0.24 : 1;

        const ds = targetScale - animState.scales[i];
        const dl = targetLift - animState.lifts[i];
        const da = targetAlpha - animState.alphas[i];

        if (
          Math.abs(ds) > 0.004 ||
          Math.abs(dl) > 0.04 ||
          Math.abs(da) > 0.004
        ) {
          animState.scales[i] += ds * blend;
          animState.lifts[i] += dl * blend;
          animState.alphas[i] += da * blend;
          if (!instant) animating = true;
        } else {
          animState.scales[i] = targetScale;
          animState.lifts[i] = targetLift;
          animState.alphas[i] = targetAlpha;
        }
      }
      return animating;
    }

    function measure() {
      const box = surface!.getBoundingClientRect();
      if (box.width < 1 || box.height < 1) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      surface!.width = Math.round(box.width * dpr);
      surface!.height = Math.round(box.height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout = createCityLayout(data, box.width, box.height);
      dirty = false;
    }

    function paint() {
      try {
        if (dirty) measure();
        if (!layout) return;
        const filterSet = highlighted();
        drawCity(context, layout, time(), selected, filterSet, animState);
        host!.dataset.canvasReady = "true";
        host!.dataset.cityState =
          reduced.matches || elapsed >= CITY_DURATION ? "complete" : "building";
        const annotation = getPeakAnnotation(layout, time());
        if (peak.current) {
          peak.current.style.opacity =
            selected === null && filterSet === null
              ? String(annotation?.progress ?? 0)
              : "0";
          if (annotation) {
            peak.current.style.left = `${annotation.end.x}px`;
            peak.current.style.top = `${annotation.end.y - 50}px`;
          }
        }
        if (tooltip.current) {
          const building = layout.buildings.find(
            (item) => item.index === selected,
          );
          tooltip.current.hidden = !building;
          if (building) {
            const roof = getBuildingGeometry(
              building,
              time(),
              animState.scales[building.index],
              animState.lifts[building.index],
            ).roof;
            const w = tooltip.current.offsetWidth || 200;
            tooltip.current.style.left = `${Math.max(8, Math.min(layout.width - w - 8, roof.x - w / 2))}px`;
            tooltip.current.style.top = `${Math.max(8, Math.min(layout.height - 84, roof.y - 84))}px`;
          }
        }
      } catch {
        failed = true;
        host!.dataset.canvasArmed = "false";
        host!.dataset.canvasReady = "false";
        if (peak.current) peak.current.style.opacity = "0";
        if (tooltip.current) tooltip.current.hidden = true;
      }
    }

    function tick(now: number) {
      frame = 0;
      if (!canDraw()) {
        lastTime = null;
        return;
      }
      if (!started) {
        started = true;
        lastTime = now;
      }
      const dt = lastTime !== null ? Math.max(0, now - lastTime) : 16;
      if (lastTime !== null)
        elapsed = Math.min(CITY_DURATION, elapsed + Math.min(dt, 64));
      lastTime = now;
      const morphing = stepAnimation(dt);
      paint();
      if (
        !failed &&
        ((!reduced.matches && elapsed < CITY_DURATION) || morphing)
      )
        frame = requestAnimationFrame(tick);
      else lastTime = null;
    }

    function schedule() {
      if (!frame && canDraw()) frame = requestAnimationFrame(tick);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = null;
    }
    function select(index: number | null, announce = false) {
      selected = index;
      const day = index === null ? null : data.days[index];
      if (day) {
        keyboardIndex = index!;
        const count = `${day.contributionCount} ${translate(day.contributionCount === 1 ? "contribution" : "contributions", language)}`;
        if (tooltip.current) {
          tooltip.current.querySelector("strong")!.textContent = count;
          const badge = tooltip.current.querySelector("em");
          if (badge) {
            badge.textContent = LEVEL_LABEL[day.contributionLevel] ?? "Activity";
          }
          tooltip.current.querySelector("span")!.textContent = formatDate(
            day.date,
          );
        }
        if (dateInput.current) dateInput.current.value = day.date;
        if (announce && live.current)
          live.current.textContent = `${formatDate(day.date)}: ${count}.${pinned !== null ? " Selected." : ""}`;
      } else if (announce && live.current)
        live.current.textContent = "Selection cleared.";
      schedule();
    }

    const pointAt = (event: PointerEvent) => {
      const rect = surface!.getBoundingClientRect();
      return layout
        ? hitTestCity(
            layout,
            event.clientX - rect.left,
            event.clientY - rect.top,
            time(),
          )
        : null;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const index = pointAt(event);
      surface!.style.cursor = index !== null ? "pointer" : "default";
      if (pinned !== null) return;
      if (index !== selected) select(index);
    };
    const leave = () => {
      surface!.style.cursor = "default";
      if (pinned === null) select(null);
    };
    let downPoint: { x: number; y: number } | null = null;
    const down = (event: PointerEvent) => {
      downPoint = { x: event.clientX, y: event.clientY };
    };
    const click = (event: PointerEvent) => {
      if (downPoint) {
        const moved = Math.hypot(
          event.clientX - downPoint.x,
          event.clientY - downPoint.y,
        );
        downPoint = null;
        if (moved > 10) return;
      }
      const index = pointAt(event);
      pinned = pinned === index ? null : index;
      select(pinned, true);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        pinned = null;
        select(null, true);
        return;
      }
      let index = selected ?? keyboardIndex;
      switch (event.key) {
        case "ArrowRight":
          index += 7;
          break;
        case "ArrowLeft":
          index -= 7;
          break;
        case "ArrowDown":
          index += 1;
          break;
        case "ArrowUp":
          index -= 1;
          break;
        case "Home":
          index = 0;
          break;
        case "End":
          index = data.days.length - 1;
          break;
        case "Enter":
        case " ":
          break;
        default:
          return;
      }
      event.preventDefault();
      pinned = Math.max(0, Math.min(data.days.length - 1, index));
      select(pinned, true);
    };
    const pause = () => {
      transitionPaused = true;
      stop();
    };
    const resume = () => {
      transitionPaused = false;
      schedule();
    };
    const visibility = () => {
      if (document.hidden) stop();
      else schedule();
    };
    const preference = () => {
      stop();
      if (reduced.matches) elapsed = CITY_DURATION;
      schedule();
    };
    const resize = () => {
      dirty = true;
      schedule();
    };
    const focus = () => {
      if (selected === null) select(keyboardIndex, true);
    };
    driver.current = {
      replay() {
        stop();
        elapsed = 0;
        started = false;
        pinned = null;
        selected = null;
        activeFilter = "all";
        setFilter("all");
        if (dateInput.current) dateInput.current.value = "";
        if (live.current)
          live.current.textContent = reduced.matches
            ? "Completed city. Reduced motion is enabled."
            : "Replaying city construction.";
        schedule();
      },
      selectDate(value) {
        const index = data.days.findIndex((day) => day.date === value);
        pinned = index < 0 ? null : index;
        select(pinned, true);
      },
      setFilter(nextFilter) {
        activeFilter = nextFilter;
        pinned = null;
        selected = null;
        if (dateInput.current) dateInput.current.value = "";
        if (live.current) {
          if (nextFilter === "all") {
            live.current.textContent = "Showing all days.";
          } else if (nextFilter === "peak") {
            live.current.textContent = `Highlighting ${filterSets.peakSet.size} high-activity days.`;
          } else if (nextFilter === "streak") {
            live.current.textContent = `Highlighting longest streak of ${stats.longestStreak} days.`;
          } else if (nextFilter.startsWith("month:")) {
            const monthKey = nextFilter.slice(6);
            const month = stats.monthlyTotals.find((m) => m.key === monthKey);
            live.current.textContent = month
              ? `Highlighting ${month.label} with ${month.count} contributions.`
              : "Highlighting selected month.";
          }
        }
        schedule();
      },
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible =
          entry.isIntersecting && (started || entry.intersectionRatio >= 0.2);
        if (visible) schedule();
        else stop();
      },
      { threshold: [0, 0.2] },
    );
    observer.observe(surface);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(surface);
    surface.addEventListener("pointerdown", down, { passive: true });
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerleave", leave);
    surface.addEventListener("pointerup", click);
    surface.addEventListener("keydown", key);
    surface.addEventListener("focus", focus);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", preference);
    window.addEventListener("portfolio:capture-frame", pause);
    window.addEventListener("portfolio:transition-start", pause);
    window.addEventListener("portfolio:transition-end", resume);
    window.addEventListener("portfolio:preloader-complete", resume);

    return () => {
      disposed = true;
      stop();
      driver.current = null;
      host.dataset.canvasArmed = "false";
      observer.disconnect();
      resizeObserver.disconnect();
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerleave", leave);
      surface.removeEventListener("pointerup", click);
      surface.removeEventListener("keydown", key);
      surface.removeEventListener("focus", focus);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", preference);
      window.removeEventListener("portfolio:capture-frame", pause);
      window.removeEventListener("portfolio:transition-start", pause);
      window.removeEventListener("portfolio:transition-end", resume);
      window.removeEventListener("portfolio:preloader-complete", resume);
    };
  }, [data, language, formatDate, filterSets, stats.longestStreak]);

  const handleFilterChange = (next: CityFilter) => {
    setFilter(next);
    driver.current?.setFilter(next);
  };

  const maxMonthCount = useMemo(
    () => Math.max(1, ...stats.monthlyTotals.map((m) => m.count)),
    [stats.monthlyTotals],
  );
  const maxWeekdayCount = useMemo(
    () => Math.max(1, ...stats.weekdayTotals.map((w) => w.count)),
    [stats.weekdayTotals],
  );
  const activeMonthFilter = filter.startsWith("month:")
    ? filter.slice(6)
    : null;
  const activeMonthObj = activeMonthFilter
    ? stats.monthlyTotals.find((m) => m.key === activeMonthFilter) ?? null
    : null;
  const activeTotal = Math.max(1, stats.activeDays);

  return (
    <div ref={root} className={styles.experience}>
      <div
        className={styles.filterRow}
        role="group"
        aria-label="Spotlight skyline days"
      >
        <button
          type="button"
          className={styles.filterChip}
          data-active={filter === "all"}
          aria-pressed={filter === "all"}
          onClick={() => handleFilterChange("all")}
        >
          All days <span>{data.days.length}</span>
        </button>
        {filterSets.peakSet.size > 0 && (
          <button
            type="button"
            className={styles.filterChip}
            data-active={filter === "peak"}
            aria-pressed={filter === "peak"}
            onClick={() => handleFilterChange("peak")}
          >
            Peak output <span>{filterSets.peakSet.size}</span>
          </button>
        )}
        {stats.longestStreak > 1 && (
          <button
            type="button"
            className={styles.filterChip}
            data-active={filter === "streak"}
            aria-pressed={filter === "streak"}
            onClick={() => handleFilterChange("streak")}
          >
            Longest streak <span>{stats.longestStreak}d</span>
          </button>
        )}
        {activeMonthObj && (
          <button
            type="button"
            className={styles.filterChip}
            data-active="true"
            aria-pressed="true"
            onClick={() => handleFilterChange("all")}
          >
            {activeMonthObj.label} <span>{activeMonthObj.count} ×</span>
          </button>
        )}
      </div>

      <div className={styles.canvasStage}>
        <div className={styles.fallback}>{children}</div>
        <canvas
          ref={canvas}
          className={styles.canvas}
          tabIndex={0}
          role="group"
          aria-roledescription="interactive contribution city"
          aria-label={`GitHub contribution city for ${data.username}`}
          aria-describedby="contribution-city-description contribution-city-help"
        />
        {data.maxDay && (
          <div ref={peak} className={styles.peak} aria-hidden="true">
            <span>Most active day</span>
            <strong>
              {data.maxDay.contributionCount} <CityT>contributions</CityT>
            </strong>
            <time dateTime={data.maxDay.date}>
              {formatDate(data.maxDay.date)}
            </time>
          </div>
        )}
        <div ref={tooltip} className={styles.tooltip} hidden aria-hidden="true">
          <div className={styles.tooltipHead}>
            <strong />
            <em />
          </div>
          <span />
        </div>
        <div className={styles.districtDates} aria-hidden="true">
          {districts.map((district) => (
            <span key={district.index} style={{ top: district.bottom - 20 }}>
              {district.startDate.slice(0, 7)} <span>—</span>{" "}
              {district.endDate.slice(0, 7)}
            </span>
          ))}
        </div>
      </div>

      <div className={styles.draftingBar}>
        <div className={styles.draftingLeft}>
          <p id="contribution-city-help" className={styles.cityNote}>
            <span aria-hidden="true">↗</span> Hover or tap any building ·
            Arrows to step · Esc to clear
          </p>
        </div>
        <div
          className={styles.legend}
          aria-label="Building colours range from no activity to the fourth GitHub quartile"
        >
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <i key={level} data-level={level} aria-hidden="true" />
          ))}
          <span>More</span>
        </div>
        <div className={styles.draftingRight}>
          <label className={styles.datePicker}>
            <span>Find day</span>
            <input
              ref={dateInput}
              type="date"
              min={data.startDate}
              max={data.endDate}
              onChange={(event) =>
                driver.current?.selectDate(event.target.value)
              }
            />
          </label>
          <button
            className={styles.replay}
            type="button"
            onClick={() => driver.current?.replay()}
          >
            <RotateCcw size={13} aria-hidden="true" /> <CityT>Replay</CityT>
          </button>
        </div>
      </div>

      <div className={styles.insightsGrid}>
        <div className={styles.insightCard}>
          <div className={styles.insightHead}>
            <div>
              <h3>Monthly cadence</h3>
              <p>Click any month to spotlight its towers in the skyline</p>
            </div>
            {stats.mostActiveMonth && (
              <span className={styles.insightBadge}>
                Peak: {stats.mostActiveMonth.label}
              </span>
            )}
          </div>
          <div
            className={styles.monthBars}
            role="group"
            aria-label="Monthly contributions breakdown"
          >
            {stats.monthlyTotals.map((month) => {
              const isSelected = activeMonthFilter === month.key;
              const pct = Math.max(
                month.count > 0 ? 10 : 4,
                Math.round((month.count / maxMonthCount) * 100),
              );
              return (
                <button
                  key={month.key}
                  type="button"
                  className={styles.monthBarBtn}
                  data-active={isSelected}
                  data-empty={month.count === 0}
                  aria-pressed={isSelected}
                  title={`${month.label}: ${month.count} contributions across ${month.activeDays} active days`}
                  onClick={() =>
                    handleFilterChange(isSelected ? "all" : `month:${month.key}`)
                  }
                >
                  <span className={styles.monthBarValue}>
                    {month.count > 0 ? month.count : ""}
                  </span>
                  <span className={styles.monthBarTrack}>
                    <span
                      className={styles.monthBarFill}
                      style={{ height: `${pct}%` }}
                    />
                  </span>
                  <span className={styles.monthBarLabel}>
                    {month.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.insightCard}>
          <div className={styles.insightHead}>
            <div>
              <h3>Weekday rhythm</h3>
              <p>Commit distribution across the week</p>
            </div>
            {stats.bestWeekday && (
              <span className={styles.insightBadge}>
                Best: {stats.bestWeekday.label} ({stats.bestWeekday.count})
              </span>
            )}
          </div>
          <div className={styles.weekdayList}>
            {stats.weekdayTotals.map((item) => {
              const pct = Math.round((item.count / maxWeekdayCount) * 100);
              const isBest = stats.bestWeekday?.label === item.label;
              return (
                <div
                  key={item.label}
                  className={styles.weekdayRow}
                  data-best={isBest}
                >
                  <span className={styles.weekdayName}>{item.label}</span>
                  <div className={styles.weekdayTrack}>
                    <div
                      className={styles.weekdayFill}
                      style={{ width: `${Math.max(item.count > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                  <span className={styles.weekdayCount}>{item.count}</span>
                </div>
              );
            })}
          </div>

          <div className={styles.intensityBlock}>
            <div className={styles.intensityHead}>
              <span>Active day intensity</span>
              <span>{stats.activeRate}% active year</span>
            </div>
            <div
              className={styles.intensityBar}
              aria-label="Breakdown of active days by intensity level"
            >
              {[
                { key: "first", count: stats.levelCounts.first, level: 1, label: "Light" },
                { key: "second", count: stats.levelCounts.second, level: 2, label: "Steady" },
                { key: "third", count: stats.levelCounts.third, level: 3, label: "High" },
                { key: "fourth", count: stats.levelCounts.fourth, level: 4, label: "Peak" },
              ]
                .filter((seg) => seg.count > 0)
                .map((seg) => (
                  <span
                    key={seg.key}
                    data-level={seg.level}
                    style={{ width: `${(seg.count / activeTotal) * 100}%` }}
                    title={`${seg.label}: ${seg.count} days`}
                  />
                ))}
            </div>
            <div className={styles.intensityMeta}>
              <span>Light {stats.levelCounts.first}d</span>
              <span>Steady {stats.levelCounts.second}d</span>
              <span>High {stats.levelCounts.third}d</span>
              <span>Peak {stats.levelCounts.fourth}d</span>
            </div>
          </div>
        </div>
      </div>

      <p
        ref={live}
        className={styles.srOnly}
        aria-live="polite"
        aria-atomic="true"
      />
    </div>
  );
}
