import "next/dist/compiled/server-only";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import type { Collection, Filter } from "mongodb";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";

const quarterHourMs = 15 * 60_000;
const dayMs = 24 * 60 * 60_000;
type Bucket = {
  _id: string;
  expires: Date;
  counts: Record<string, number>;
};
let local: Bucket | undefined;
let shared: Promise<Collection<Bucket>> | undefined;

function sharedBuckets() {
  shared ??= (async () => {
    const db = await getMongoDb();
    if (!db) throw new Error("Contact throttling storage is unavailable.");
    const buckets = db.collection<Bucket>("contact_rate_limits");
    await buckets.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
    return buckets;
  })().catch((error) => {
    shared = undefined;
    throw error;
  });
  return shared;
}

function clientNetwork(request: Request) {
  const header =
    process.env.VERCEL === "1" ? "x-vercel-forwarded-for" : "x-forwarded-for";
  const ip = request.headers.get(header)?.split(",")[0]?.trim() ?? "";
  switch (isIP(ip)) {
    case 4:
      return ip;
    case 6: {
      // Group IPv6 addresses by /64 so privacy addresses share a limit.
      const canonical = new URL(`http://[${ip.split("%")[0]}]`).hostname.slice(
        1,
        -1,
      );
      const [head, tail] = canonical.split("::");
      const first = head ? head.split(":") : [];
      const last = tail ? tail.split(":") : [];
      const words =
        tail === undefined
          ? first
          : [
              ...first,
              ...Array<string>(8 - first.length - last.length).fill("0"),
              ...last,
            ];
      if (words.slice(0, 6).join(":") === "0:0:0:0:0:ffff") {
        const [high, low] = words.slice(6).map((word) => parseInt(word, 16));
        return [high >> 8, high & 255, low >> 8, low & 255].join(".");
      }
      return words.slice(0, 4).join(":");
    }
    default:
      return "unknown";
  }
}

export async function limitLetter(request: Request, now = Date.now()) {
  const client = createHash("sha256")
    .update(clientNetwork(request))
    .digest("hex");
  const date = new Date(now);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const monthEnd = Date.UTC(year, month + 1, 1);
  const day = Math.floor(now / dayMs);
  const window = Math.floor(now / quarterHourMs);
  const windowEnd = (window + 1) * quarterHourMs;
  const dayEnd = (day + 1) * dayMs;
  const key = `month:${year}:${month + 1}`;
  const limits = [
    { name: "site", cap: 150, end: monthEnd },
    { name: `client_${client}`, cap: 25, end: monthEnd },
    { name: `day_${day}`, cap: 20, end: dayEnd },
    { name: `day_${day}_${client}`, cap: 5, end: dayEnd },
    { name: `window_${window}`, cap: 10, end: windowEnd },
    { name: `window_${window}_${client}`, cap: 3, end: windowEnd },
  ];
  const retryAfter = (counts: Bucket["counts"] | undefined) =>
    Math.max(
      0,
      ...limits.map(({ name, cap, end }) =>
        (counts?.[name] ?? 0) >= cap ? Math.ceil((end - now) / 1000) : 0,
      ),
    );
  const expires = new Date(monthEnd + dayMs);

  if (!isMongoConfigured()) {
    if (process.env.VERCEL === "1")
      throw new Error("Shared contact throttling is required on Vercel.");
    // Single-process local/self-hosted fallback. Vercel always requires shared storage.
    if (local?._id !== key) local = { _id: key, expires, counts: {} };
    const delay = retryAfter(local.counts);
    if (delay) return delay;
    for (const { name } of limits)
      local.counts[name] = (local.counts[name] ?? 0) + 1;
    return 0;
  }

  // Keep the month's counters in one bounded document so all checks and increments
  // are atomic, including concurrent requests from separate serverless instances.
  const buckets = await sharedBuckets();
  const filter: Filter<Bucket> = {
    _id: key,
    $and: limits.map(({ name, cap }) => ({
      $or: [
        { [`counts.${name}`]: { $lt: cap } },
        { [`counts.${name}`]: { $exists: false } },
      ],
    })),
  };
  const increment = Object.fromEntries(
    limits.map(({ name }) => [`counts.${name}`, 1]),
  );
  // An upsert against a capped bucket also encounters a duplicate _id. Retrying
  // as an update handles a simultaneous insert without bypassing any limit.
  try {
    await buckets.updateOne(
      filter,
      { $setOnInsert: { expires }, $inc: increment },
      { upsert: true },
    );
    return 0;
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  const result = await buckets.updateOne(filter, { $inc: increment });
  if (result.modifiedCount) return 0;
  const bucket = await buckets.findOne({ _id: key });
  return retryAfter(bucket?.counts) || 1;
}
