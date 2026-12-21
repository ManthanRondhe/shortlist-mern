import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { app, Job } from "../server/api.js";
import { once } from "node:events";
let db, server, url;
before(async () => {
  db = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
  await mongoose.connect(db.getUri());
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  url = "http://127.0.0.1:" + server.address().port + "/api/jobs";
});
after(async () => {
  server?.close();
  await mongoose.disconnect();
  await db?.stop();
});
async function call(method, status, data, suffix = "") {
  const response = await fetch(url + suffix, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  assert.equal(response.status, status);
  const body = await response.json();
  if (status >= 400) assert.ok(body.error);
  return body;
}
const sample = { company: "  Aurora ", role: "Developer", stage: "Saved" };
test("create, read, update, delete and stale IDs", async () => {
  const job = await call("POST", 201, sample);
  const path = "/" + job._id;
  assert.equal((await Job.findById(job._id)).company, "Aurora");
  assert.equal((await call("GET", 200))[0]._id, job._id);
  await call(
    "PUT",
    200,
    { ...sample, stage: "Interview", followUp: "2027-01-02" },
    path,
  );
  assert.equal((await Job.findById(job._id)).stage, "Interview");
  await call("PUT", 400, { ...sample, stage: "Invalid" }, path);
  assert.equal((await call("GET", 200))[0].followUp, "2027-01-02");
  await call("DELETE", 200, undefined, path);
  assert.equal(await Job.countDocuments(), 0);
  await call("DELETE", 404, undefined, path);
  await call("PUT", 404, sample, path);
});
test("reject invalid input without inserting documents", async () => {
  for (const invalid of [
    { company: " " },
    { role: "x".repeat(91) },
    { followUp: "2025-02-29" },
    { stage: "Unknown" },
    { unexpected: true },
  ]) {
    await call("POST", 400, { ...sample, ...invalid });
  }
  await call("DELETE", 400, undefined, "/bad");
  assert.equal(await Job.countDocuments(), 0);
});
test("handle bad JSON and unsupported content types", async () => {
  for (const [type, status] of [
    ["application/json", 400],
    ["text/plain", 415],
  ]) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": type },
      body: "{",
    });
    assert.equal(response.status, status);
    assert.ok((await response.json()).error);
  }
});
test("newest first, with deterministic ordering on ties", async () => {
  await Job.init();
  const a = await Job.create(sample);
  const b = await Job.create(sample);
  const c = await Job.create(sample);
  await Job.collection.updateMany(
    { _id: { $in: [a._id, b._id] } },
    { $set: { updatedAt: new Date(0) } },
  );
  const rows = await call("GET", 200);
  assert.deepEqual(
    rows.map((j) => j._id),
    [c.id, b.id, a.id],
  );
  const indexes = await Job.collection.indexes();
  assert.ok(indexes.some((i) => i.key.updatedAt === -1 && i.key._id === -1));
});
test("hosted visitors can only see and modify their own records", async (t) => {
  process.env.HOSTED_DEMO = "1";
  t.after(() => {
    delete process.env.HOSTED_DEMO;
  });
  async function visit() {
    const r = await fetch(url);
    assert.deepEqual(await r.json(), []);
    const cookie = r.headers.get("set-cookie");
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    return cookie.split(";")[0];
  }
  const first = await visit();
  const send = (cookie, method, path = "", data) =>
    fetch(url + path, {
      method,
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  const created = await (await send(first, "POST", "", sample)).json();
  assert.ok(created._id);
  assert.equal(created.owner, undefined);
  const second = await visit();
  const path = "/" + created._id;
  assert.equal((await send(second, "PUT", path, sample)).status, 404);
  assert.equal((await send(second, "DELETE", path)).status, 404);
  assert.equal((await send(first, "PUT", path, sample)).status, 200);
  assert.equal((await (await send(first, "GET")).json()).length, 1);
  await Job.collection.updateOne(
    { _id: new mongoose.Types.ObjectId(created._id) },
    { $set: { expiresAt: new Date(0) } },
  );
  assert.deepEqual(await (await send(first, "GET")).json(), []);
});
