import "next/dist/compiled/server-only";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import type { Collection } from "mongodb";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";

const windowMs = 15 * 60_000;
const perClient = 5;
const total = 40;
type Bucket = {
  _id: string;
  expires: Date;
  total: number;
  clients: Record<string, number>;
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

export async function limitLetter(request: Request, now = Date.now()) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const client = createHash("sha256")
    .update(isIP(ip) ? ip : "unknown")
    .digest("hex");
  const start = Math.floor(now / windowMs) * windowMs;
  const key = String(start);
  const expires = new Date(start + windowMs);
  const retryAfter = Math.max(1, Math.ceil((expires.getTime() - now) / 1000));

  if (!isMongoConfigured()) {
    // One bounded in-memory bucket for deployments running a single Node process.
    if (local?._id !== key)
      local = { _id: key, expires, total: 0, clients: {} };
    const used = local.clients[client] ?? 0;
    if (used >= perClient || local.total >= total) return retryAfter;
    local.clients[client] = used + 1;
    local.total++;
    return 0;
  }

  const buckets = await sharedBuckets();
  const clientCount = `clients.${client}`;
  const filter = {
    _id: key,
    total: { $lt: total },
    $or: [
      { [clientCount]: { $lt: perClient } },
      { [clientCount]: { $exists: false } },
    ],
  };
  try {
    // A capped bucket can no longer match, and its existing _id blocks the upsert.
    await buckets.updateOne(
      filter,
      { $setOnInsert: { expires }, $inc: { total: 1, [clientCount]: 1 } },
      { upsert: true },
    );
    return 0;
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    // Another request may have created the bucket between filter and insert.
    const existing = await buckets.updateOne(filter, {
      $inc: { total: 1, [clientCount]: 1 },
    });
    return existing.modifiedCount ? 0 : retryAfter;
  }
}
