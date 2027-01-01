import type {
  ContributionData,
  ContributionDay,
  ContributionLevel,
} from "./github-contributions";

export type CityPoint = { x: number; y: number };
export type CityPalette = {
  front: string;
  side: string;
  top: string;
  edge: string;
};
export type CityBuilding = {
  /** Original chronological daily-array index, independent of painter order. */
  index: number;
  day: ContributionDay;
  week: number;
  weekday: number;
  district: number;
  x: number;
  y: number;
  width: number;
  depthX: number;
  depthY: number;
  height: number;
  delay: number;
  palette: CityPalette;
};
export type CityDistrict = {
  index: number;
  top: number;
  bottom: number;
  startDate: string;
  endDate: string;
  ground: CityPoint[];
};
export type CityMonthMarker = {
  label: string;
  key: string;
  x: number;
  y: number;
  district: number;
};
export type CityWeekdayTick = {
  label: string;
  x: number;
  y: number;
  district: number;
};
export type CityFilter = "all" | "peak" | "streak" | `month:${string}`;
export type CityMonthSummary = {
  key: string;
  label: string;
  shortLabel: string;
  count: number;
  activeDays: number;
  indices: number[];
};
export type CityWeekdaySummary = {
  weekday: number;
  label: string;
  count: number;
  activeDays: number;
};
export type CityStats = {
  activeDays: number;
  activeRate: number;
  avgPerActiveDay: number;
  avgPerWeek: number;
  longestStreak: number;
  longestStreakIndices: number[];
  longestStreakRange: { start: string; end: string } | null;
  mostActiveMonth: { label: string; count: number } | null;
  monthlyTotals: CityMonthSummary[];
  weekdayTotals: CityWeekdaySummary[];
  bestWeekday: { label: string; count: number } | null;
  levelCounts: {
    none: number;
    first: number;
    second: number;
    third: number;
    fourth: number;
  };
};
export type CityLayout = {
  width: number;
  height: number;
  buildings: CityBuilding[];
  districts: CityDistrict[];
  peak: CityBuilding | null;
  monthMarkers: CityMonthMarker[];
  weekdayTicks: CityWeekdayTick[];
};
export type CityGeometry = {
  front: CityPoint[];
  side: CityPoint[];
  top: CityPoint[];
  roof: CityPoint;
  height: number;
};

const DAY = 86_400_000;
const RISE_DURATION = 780;
const WAVE_DURATION = 1470;
const ANNOTATION_START = 2280;
export const CITY_DURATION = 2800;
export const CITY_GROUND = { fill: "#e0cbbb", stroke: "#aa877d" };
export const CITY_LEADER = "#713139";

const PALETTES: Record<ContributionLevel, CityPalette> = {
  NONE: { front: "#c7aea0", side: "#b5968b", top: "#dbc6b7", edge: "#a7887d" },
  FIRST_QUARTILE: {
    front: "#98706c",
    side: "#704b50",
    top: "#c79d87",
    edge: "#e4bf9f",
  },
  SECOND_QUARTILE: {
    front: "#a65e58",
    side: "#783d46",
    top: "#d78e73",
    edge: "#ebba92",
  },
  THIRD_QUARTILE: {
    front: "#ae4b43",
    side: "#79323c",
    top: "#df7e60",
    edge: "#f0aa80",
  },
  FOURTH_QUARTILE: {
    front: "#b43e38",
    side: "#792933",
    top: "#e87555",
    edge: "#f5ab78",
  },
};
const SELECTED: CityPalette = {
  front: "#ca493d",
  side: "#852d37",
  top: "#f1a46e",
  edge: "#ffcd95",
};
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Truthful statistics computed directly from the validated daily snapshot. */
export function computeContributionStats(data: ContributionData): CityStats {
  let activeDays = 0;
  let longestStreak = 0;
  let longestStart = -1;
  let currentStreak = 0;
  let currentStart = -1;
  const monthMap = new Map<string, CityMonthSummary>();
  const weekdayTotals: CityWeekdaySummary[] = SHORT_WEEKDAYS.map(
    (label, weekday) => ({ weekday, label, count: 0, activeDays: 0 }),
  );
  const levelCounts = { none: 0, first: 0, second: 0, third: 0, fourth: 0 };

  for (let index = 0; index < data.days.length; index++) {
    const day = data.days[index];
    const monthKey = day.date.slice(0, 7);
    let monthEntry = monthMap.get(monthKey);
    if (!monthEntry) {
      const [year, month] = monthKey.split("-").map(Number);
      const shortLabel = SHORT_MONTHS[(month - 1) % 12];
      monthEntry = {
        key: monthKey,
        label: `${shortLabel} ${year}`,
        shortLabel,
        count: 0,
        activeDays: 0,
        indices: [],
      };
      monthMap.set(monthKey, monthEntry);
    }
    monthEntry.indices.push(index);

    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    weekdayTotals[weekday].count += day.contributionCount;

    switch (day.contributionLevel) {
      case "FIRST_QUARTILE":
        levelCounts.first += 1;
        break;
      case "SECOND_QUARTILE":
        levelCounts.second += 1;
        break;
      case "THIRD_QUARTILE":
        levelCounts.third += 1;
        break;
      case "FOURTH_QUARTILE":
        levelCounts.fourth += 1;
        break;
      default:
        levelCounts.none += 1;
        break;
    }

    if (day.contributionCount > 0) {
      activeDays += 1;
      monthEntry.count += day.contributionCount;
      monthEntry.activeDays += 1;
      weekdayTotals[weekday].activeDays += 1;
      if (currentStreak === 0) currentStart = index;
      currentStreak += 1;
      if (currentStreak > longestStreak) {
        longestStreak = currentStreak;
        longestStart = currentStart;
      }
    } else {
      currentStreak = 0;
      currentStart = -1;
    }
  }

  const longestStreakIndices: number[] = [];
  if (longestStreak > 0 && longestStart >= 0) {
    for (let i = 0; i < longestStreak; i++) {
      longestStreakIndices.push(longestStart + i);
    }
  }
  const longestStreakRange =
    longestStreak > 0 && longestStart >= 0
      ? {
          start: data.days[longestStart].date,
          end: data.days[longestStart + longestStreak - 1].date,
        }
      : null;

  const monthlyTotals = Array.from(monthMap.values());
  let mostActiveMonth: { label: string; count: number } | null = null;
  for (const month of monthlyTotals) {
    if (month.count > (mostActiveMonth?.count ?? 0)) {
      mostActiveMonth = { label: month.label, count: month.count };
    }
  }

  let bestWeekday: { label: string; count: number } | null = null;
  for (const day of weekdayTotals) {
    if (day.count > (bestWeekday?.count ?? 0)) {
      bestWeekday = { label: day.label, count: day.count };
    }
  }

  const totalDays = Math.max(1, data.days.length);
  const weeks = Math.max(1, totalDays / 7);
  const activeRate = Math.round((activeDays / totalDays) * 100);
  const avgPerActiveDay =
    activeDays > 0
      ? Math.round((data.totalContributions / activeDays) * 10) / 10
      : 0;
  const avgPerWeek =
    Math.round((data.totalContributions / weeks) * 10) / 10;

  return {
    activeDays,
    activeRate,
    avgPerActiveDay,
    avgPerWeek,
    longestStreak,
    longestStreakIndices,
    longestStreakRange,
    mostActiveMonth,
    monthlyTotals,
    weekdayTotals,
    bestWeekday,
    levelCounts,
  };
}

/** Silky ease-out-quart: smooth architectural rise with zero overshoot jitter. */
function riseProgress(elapsedMs: number, delay: number) {
  const progress =
    elapsedMs === Infinity ? 1 : clamp01((elapsedMs - delay) / RISE_DURATION);
  if (!Number.isFinite(progress) || progress <= 0) return 0;
  if (progress >= 1) return 1;
  return 1 - (1 - progress) ** 4;
}

/**
 * A calendar viewed from slightly above its Saturday/front edge. Sunday is
 * the far row; weeks remain left-to-right. Phones use two chronological
 * districts so each day retains a useful width instead of shrinking to a dot.
 * This work runs on resize/data changes, never inside the animation loop.
 */
export function createCityLayout(
  data: ContributionData,
  width: number,
  height: number,
): CityLayout {
  const w = Number.isFinite(width) ? Math.max(0, width) : 0;
  const h = Number.isFinite(height) ? Math.max(0, height) : 0;
  const layout: CityLayout = {
    width: w,
    height: h,
    buildings: [],
    districts: [],
    peak: null,
    monthMarkers: [],
    weekdayTicks: [],
  };
  if (w < 64 || h < 120 || !data.days.length) return layout;

  const firstDate = new Date(`${data.days[0].date}T00:00:00Z`);
  const firstSunday = firstDate.getTime() - firstDate.getUTCDay() * DAY;
  const entries = data.days.map((day, index) => {
    const date = new Date(`${day.date}T00:00:00Z`);
    const offset = Math.round((date.getTime() - firstSunday) / DAY);
    return {
      day,
      index,
      week: Math.floor(offset / 7),
      weekday: date.getUTCDay(),
    };
  });
  const weekCount = Math.max(...entries.map((entry) => entry.week)) + 1;
  const districtCount = w < 600 && weekCount > 30 ? 2 : 1;
  const weeksPerDistrict = Math.ceil(weekCount / districtCount);
  const districtHeight = h / districtCount;
  const inset = w < 600 ? 14 : 30;
  // Each far row shifts by .43 cells. The .32-cell extrusion leaves an
  // alley between successive rows and keeps adjacent weeks distinct.
  const pitch = (w - inset * 2) / (weeksPerDistrict + 6 * 0.43 + 0.32);
  const buildingWidth = pitch * 0.64;
  const depthX = pitch * 0.32;
  const depthY = Math.min(8, pitch * 0.3);
  const rowX = pitch * 0.43;
  const rowY = depthY + Math.min(2.5, pitch * 0.12);
  const maximum = Math.max(
    0,
    ...entries.map(({ day }) => day.contributionCount),
  );
  const maxHeight = Math.min(195, districtHeight * 0.45);

  for (let districtIndex = 0; districtIndex < districtCount; districtIndex++) {
    const districtEntries = entries.filter(
      (entry) => Math.floor(entry.week / weeksPerDistrict) === districtIndex,
    );
    if (!districtEntries.length) continue;
    const localWeeks =
      Math.max(
        ...districtEntries.map((entry) => entry.week % weeksPerDistrict),
      ) + 1;
    const footprintWidth =
      (localWeeks - 1) * pitch + buildingWidth + depthX + 6 * rowX;
    const originX = (w - footprintWidth) / 2;
    const top = districtIndex * districtHeight;
    const baseline = top + districtHeight - (w < 600 ? 32 : 42);
    const right = originX + (localWeeks - 1) * pitch + buildingWidth;
    layout.districts.push({
      index: districtIndex,
      top,
      bottom: top + districtHeight,
      startDate: districtEntries[0].day.date,
      endDate: districtEntries[districtEntries.length - 1].day.date,
      ground: [
        { x: originX - 5, y: baseline + 5 },
        { x: right + 5, y: baseline + 5 },
        {
          x: right + 6 * rowX + depthX + 5,
          y: baseline - 6 * rowY - depthY - 5,
        },
        {
          x: originX + 6 * rowX + depthX - 5,
          y: baseline - 6 * rowY - depthY - 5,
        },
      ],
    });
    const seenMonths = new Set<string>();
    let lastMarkerX = -Infinity;
    for (const entry of districtEntries) {
      const behind = 6 - entry.weekday;
      const localWeek = entry.week % weeksPerDistrict;
      const monthKey = entry.day.date.slice(0, 7);
      if (!seenMonths.has(monthKey)) {
        seenMonths.add(monthKey);
        const markerX = originX + localWeek * pitch;
        if (markerX - lastMarkerX >= (w < 600 ? 34 : 38)) {
          lastMarkerX = markerX;
          const monthNum = Number(entry.day.date.slice(5, 7));
          layout.monthMarkers.push({
            label: SHORT_MONTHS[(monthNum - 1) % 12],
            key: monthKey,
            x: markerX,
            y: baseline + 20,
            district: districtIndex,
          });
        }
      }
      layout.buildings.push({
        ...entry,
        district: districtIndex,
        x: originX + localWeek * pitch + behind * rowX,
        y: baseline - behind * rowY,
        width: buildingWidth,
        depthX,
        depthY,
        height:
          maximum && entry.day.contributionCount
            ? maxHeight * Math.sqrt(entry.day.contributionCount / maximum)
            : 0,
        delay:
          WAVE_DURATION *
          ((0.8 * entry.weekday) / 6 +
            (0.2 * entry.week) / Math.max(1, weekCount - 1)),
        palette: PALETTES[entry.day.contributionLevel],
      });
    }
    if (w >= 600) {
      for (const [weekday, label] of [
        [0, "Sun"],
        [3, "Wed"],
        [6, "Sat"],
      ] as const) {
        const behind = 6 - weekday;
        layout.weekdayTicks.push({
          label,
          x: Math.max(4, originX + behind * rowX - 24),
          y: baseline - behind * rowY,
          district: districtIndex,
        });
      }
    }
  }
  // Back rows first; reverse this exact order for picking visible surfaces.
  layout.buildings.sort(
    (a, b) =>
      a.district - b.district || a.weekday - b.weekday || a.week - b.week,
  );
  layout.peak =
    maximum > 0
      ? (layout.buildings.find(
          (building) => building.day.date === data.maxDay?.date,
        ) ?? null)
      : null;
  return layout;
}

export function getBuildingGeometry(
  building: CityBuilding,
  elapsedMs: number,
  heightScale = 1,
  lift = 0,
): CityGeometry {
  const { x, y, width: w, depthX: dx, depthY: dy } = building;
  const height =
    building.height * riseProgress(elapsedMs, building.delay) * heightScale;
  const baseY = y - lift;
  const roofY = baseY - height;
  return {
    height,
    front: [
      { x, y: baseY },
      { x: x + w, y: baseY },
      { x: x + w, y: roofY },
      { x, y: roofY },
    ],
    side: [
      { x: x + w, y: baseY },
      { x: x + w + dx, y: baseY - dy },
      { x: x + w + dx, y: roofY - dy },
      { x: x + w, y: roofY },
    ],
    top: [
      { x, y: roofY },
      { x: x + w, y: roofY },
      { x: x + w + dx, y: roofY - dy },
      { x: x + dx, y: roofY - dy },
    ],
    roof: { x: x + w / 2 + dx / 2, y: roofY - dy / 2 },
  };
}

export function getPeakAnnotation(layout: CityLayout, elapsedMs: number) {
  if (!layout.peak) return null;
  const district = layout.districts[layout.peak.district];
  const progress =
    elapsedMs === Infinity
      ? 1
      : clamp01(
          (elapsedMs - ANNOTATION_START) / (CITY_DURATION - ANNOTATION_START),
        );
  return {
    anchor: getBuildingGeometry(layout.peak, elapsedMs).roof,
    end: {
      x: clamp(layout.peak.x + 18, 16, Math.max(16, layout.width - 200)),
      y: district.top + 62,
    },
    progress: Number.isFinite(progress) ? progress : 0,
  };
}

function tracePolygon(ctx: CanvasRenderingContext2D, points: CityPoint[]) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index++)
    ctx.lineTo(points[index].x, points[index].y);
  ctx.closePath();
}

function fillPolygon(
  ctx: CanvasRenderingContext2D,
  points: CityPoint[],
  fill: string,
) {
  tracePolygon(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawLeader(
  ctx: CanvasRenderingContext2D,
  points: CityPoint[],
  progress: number,
) {
  const lengths = points
    .slice(1)
    .map((point, index) =>
      Math.hypot(point.x - points[index].x, point.y - points[index].y),
    );
  let remaining = lengths.reduce((sum, value) => sum + value, 0) * progress;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 0; index < lengths.length; index++) {
    const fraction = lengths[index]
      ? Math.min(1, remaining / lengths[index])
      : 1;
    ctx.lineTo(
      points[index].x + (points[index + 1].x - points[index].x) * fraction,
      points[index].y + (points[index + 1].y - points[index].y) * fraction,
    );
    remaining -= lengths[index];
    if (remaining <= 0) break;
  }
  ctx.stroke();
}

export type CityAnimationState = {
  scales: Float32Array;
  lifts: Float32Array;
  alphas: Float32Array;
};

/** One frame only. The owning component controls DPR, scheduling and cleanup. */
export function drawCity(
  ctx: CanvasRenderingContext2D,
  layout: CityLayout,
  elapsedMs: number,
  selectedIndex: number | null = null,
  highlightedIndices: ReadonlySet<number> | null = null,
  animState?: CityAnimationState,
) {
  ctx.clearRect(0, 0, layout.width, layout.height);
  ctx.save();
  ctx.lineJoin = "round";

  for (const district of layout.districts) {
    // Soft ground shadow beneath the isometric slab
    ctx.save();
    ctx.shadowColor = "rgba(54, 30, 34, 0.14)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    fillPolygon(ctx, district.ground, CITY_GROUND.fill);
    ctx.restore();

    ctx.strokeStyle = CITY_GROUND.stroke;
    ctx.lineWidth = 0.7;
    tracePolygon(ctx, district.ground);
    ctx.stroke();
  }

  // Isometric street labels: Months along the front Saturday edge + weekday ticks
  ctx.save();
  ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = "#72554e";
  ctx.textBaseline = "middle";
  for (const marker of layout.monthMarkers) {
    ctx.fillText(marker.label.toUpperCase(), marker.x, marker.y);
  }
  ctx.font = '500 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = "rgba(114, 85, 78, 0.75)";
  for (const tick of layout.weekdayTicks) {
    ctx.fillText(tick.label.toUpperCase(), tick.x, tick.y);
  }
  ctx.restore();

  const selectedBuilding =
    selectedIndex !== null
      ? (layout.buildings.find((b) => b.index === selectedIndex) ?? null)
      : null;

  const annotation = getPeakAnnotation(layout, elapsedMs);
  for (const building of layout.buildings) {
    const isSelected = building.index === selectedIndex;
    const isMuted =
      highlightedIndices !== null &&
      !highlightedIndices.has(building.index) &&
      !isSelected;
    const heightScale = animState
      ? animState.scales[building.index]
      : isMuted
        ? 0.16
        : 1;
    const lift = animState
      ? animState.lifts[building.index]
      : isSelected
        ? 4
        : 0;
    const alpha = animState
      ? animState.alphas[building.index]
      : isMuted
        ? 0.25
        : 1;
    const geometry = getBuildingGeometry(
      building,
      elapsedMs,
      heightScale,
      lift,
    );
    const isPeak =
      building === layout.peak &&
      Boolean(annotation?.progress) &&
      highlightedIndices === null;
    const isCrosshair =
      selectedBuilding !== null &&
      !isSelected &&
      building.district === selectedBuilding.district &&
      (building.week === selectedBuilding.week ||
        building.weekday === selectedBuilding.weekday);

    const palette = isSelected || isPeak ? SELECTED : building.palette;

    ctx.globalAlpha = alpha;
    if (geometry.height > 0.2) {
      fillPolygon(ctx, geometry.side, palette.side);
      fillPolygon(ctx, geometry.front, palette.front);
    }
    fillPolygon(
      ctx,
      geometry.top,
      geometry.height > 0.2 || isSelected
        ? palette.top
        : isCrosshair
          ? "#e8d2be"
          : PALETTES.NONE.top,
    );
    ctx.strokeStyle =
      geometry.height > 0.2
        ? palette.edge
        : isCrosshair
          ? "#a52e2b"
          : PALETTES.NONE.edge;
    ctx.lineWidth = isSelected ? 1.25 : isCrosshair ? 0.65 : 0.45;
    ctx.globalAlpha =
      alpha * (isSelected ? 0.98 : isCrosshair ? 0.72 : 0.48);
    ctx.stroke();
    if (geometry.height > 5) {
      // One lit vertical edge keeps very narrow neighboring buildings legible.
      ctx.beginPath();
      ctx.moveTo(building.x, building.y - lift);
      ctx.lineTo(building.x, building.y - lift - geometry.height);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (
    annotation &&
    annotation.progress > 0 &&
    highlightedIndices === null
  ) {
    ctx.strokeStyle = CITY_LEADER;
    ctx.lineWidth = 1;
    ctx.globalAlpha = annotation.progress;
    drawLeader(
      ctx,
      [
        annotation.anchor,
        { x: annotation.anchor.x, y: annotation.end.y },
        annotation.end,
      ],
      annotation.progress,
    );
    ctx.beginPath();
    ctx.arc(annotation.anchor.x, annotation.anchor.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = CITY_LEADER;
    ctx.fill();
  }
  ctx.restore();
}

function inPolygon(point: CityPoint, polygon: CityPoint[]) {
  let inside = false;
  for (
    let index = 0, previous = polygon.length - 1;
    index < polygon.length;
    previous = index++
  ) {
    const a = polygon[index];
    const b = polygon[previous];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}

/** Pick the visible roof/face, not the calendar cell hidden behind it. */
export function hitTestCity(
  layout: CityLayout,
  x: number,
  y: number,
  elapsedMs: number,
): number | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  for (let index = layout.buildings.length - 1; index >= 0; index--) {
    const building = layout.buildings[index];
    const geometry = getBuildingGeometry(building, elapsedMs);
    if (
      x < building.x ||
      x > building.x + building.width + building.depthX ||
      y > building.y ||
      y < building.y - geometry.height - building.depthY
    )
      continue;
    if (
      inPolygon({ x, y }, geometry.top) ||
      inPolygon({ x, y }, geometry.front) ||
      inPolygon({ x, y }, geometry.side)
    )
      return building.index;
  }
  return null;
}
