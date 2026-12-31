import assert from "node:assert/strict";
import Module, { createRequire } from "node:module";
import test from "node:test";

const testRequire = createRequire(import.meta.url);
const markerPath = testRequire.resolve("next/dist/compiled/server-only");
const marker = new Module(markerPath);
marker.exports = {};
marker.loaded = true;
testRequire.cache[markerPath] = marker;

const localMongo = process.env.CONTACT_TEST_MONGODB_URI;
const dbName = `contact_test_${process.pid}_${Date.now()}`;
if (localMongo) {
  process.env.MONGODB_URI = localMongo;
  process.env.MONGODB_DB_NAME = dbName;
  process.env.VERCEL = "1";
} else {
  delete process.env.MONGODB_URI;
  delete process.env.VERCEL;
}

const sec = 1000;
const hour = 3600 * sec;
const day = 24 * hour;

function request(ip: string, forwarded = ip) {
  return new Request("https://portfolio.example/api/contact", {
    headers: {
      "x-vercel-forwarded-for": ip,
      "x-forwarded-for": forwarded,
    },
  });
}

test(`contact quotas reserve atomically and reset in UTC (${localMongo ? "MongoDB" : "in memory"})`, async () => {
  const { limitLetter } = await import("../lib/contact-rate-limit");
  const firstDay = Date.UTC(2027, 0, 1);
  const client = request("2001:db8:abcd:1::1");
  const sameNetwork = request("2001:0db8:abcd:0001::2");
  const results = await Promise.all(
    Array.from({ length: 12 }, (_, index) =>
      limitLetter(index % 2 === 0 ? client : sameNetwork, firstDay),
    ),
  );
  assert.equal(results.filter((delay) => delay === 0).length, 3);
  assert.ok(results.every((delay) => delay === 0 || delay === 900));
  assert.equal(await limitLetter(sameNetwork, firstDay + hour), 0);
  assert.equal(await limitLetter(client, firstDay + hour), 0);
  assert.equal(await limitLetter(client, firstDay + hour), 23 * 3600);
  assert.equal(await limitLetter(client, firstDay + day), 0);
  assert.equal(
    await limitLetter(request("2001:db8:abcd:2::1"), firstDay + day),
    0,
  );

  const sharedDay = firstDay + 2 * day;
  for (const now of [sharedDay, sharedDay + hour]) {
    const values = await Promise.all(
      Array.from({ length: 14 }, (_, i) =>
        limitLetter(request(`192.0.2.${i + 1}`), now),
      ),
    );
    assert.equal(values.filter((delay) => delay === 0).length, 10);
  }
  assert.equal(
    await limitLetter(request("192.0.2.1"), sharedDay + 2 * hour),
    22 * 3600,
  );
  assert.equal(await limitLetter(request("192.0.2.1"), sharedDay + day), 0);

  const ipStart = Date.UTC(2027, 1, 1);
  for (let i = 1; i <= 3; i++) {
    assert.equal(
      await limitLetter(
        request("192.0.2.50", localMongo ? `192.0.2.${i}` : "192.0.2.50"),
        ipStart,
      ),
      0,
    );
  }
  assert.equal(
    await limitLetter(
      request(
        "::ffff:192.0.2.50",
        localMongo ? "192.0.2.4" : "::ffff:192.0.2.50",
      ),
      ipStart,
    ),
    900,
  );

  const monthStart = Date.UTC(2027, 2, 1);
  const nextMonth = Date.UTC(2027, 3, 1);
  for (let i = 0; i < 15; i++) {
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, j) =>
        limitLetter(request(`198.51.100.${j + 1}`), monthStart + i * day),
      ),
    );
    assert.deepEqual(results, Array(10).fill(0));
  }
  assert.equal(await limitLetter(request("198.51.100.1"), nextMonth - sec), 1);
  assert.equal(await limitLetter(request("198.51.100.1"), nextMonth), 0);

  const frequentClient = request("203.0.113.1");
  for (let i = 0; i < 5; i++) {
    const now = nextMonth + i * day;
    for (const offset of [0, 0, 0, hour, hour]) {
      assert.equal(await limitLetter(frequentClient, now + offset), 0);
    }
  }
  const may = Date.UTC(2027, 4, 1);
  assert.equal(await limitLetter(frequentClient, may - hour), 3600);
  assert.equal(await limitLetter(request("203.0.113.2"), may - hour), 0);
  assert.equal(await limitLetter(frequentClient, may), 0);
});

if (localMongo) {
  test.after(async () => {
    // This suite owns a unique database. Leave the app's test connection clean, too.
    const { getMongoDb } = await import("../lib/db/mongodb");
    const db = await getMongoDb();
    if (!db) return;
    try {
      await db.dropDatabase();
    } finally {
      await db.client.close();
    }
  });
}
