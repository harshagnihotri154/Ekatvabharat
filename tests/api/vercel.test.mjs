import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

test("Vercel functions persist enquiries, deduplicate retries and protect staff access", async () => {
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27018/?replicaSet=ebf-local";
  process.env.MONGODB_DB_NAME = `ebf_vercel_test_${randomUUID().replaceAll("-", "")}`;
  process.env.APP_ORIGINS = "https://www.ekatvabharatfoundation.com,https://ekatvabharat.vercel.app";
  process.env.ADMIN_TOKEN = "isolated-test-admin-token-" + randomUUID();
  const { default: enquiry } = await import("../../api/enquiries.js");
  const { default: health } = await import("../../api/health.js");
  const { default: overview } = await import("../../api/admin/overview.js");
  const { default: login } = await import("../../api/admin/login.js");
  const handlers = { "/api/enquiries": enquiry, "/api/health": health, "/api/admin/overview": overview, "/api/admin/login": login };
  const server = createServer((req, res) => handlers[new URL(req.url, "http://localhost").pathname](req, res));
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const database = client.db(process.env.MONGODB_DB_NAME);
  const payload = { name: "Isolated Vercel Test", email: "vercel@example.test", topic: "Volunteering", message: "Testing real database persistence without sending email.", consent: true, requestKey: randomUUID() };
  const post = (path, body, origin = "https://www.ekatvabharatfoundation.com") => fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(body) });
  try {
    assert.equal((await fetch(base + "/api/health")).status, 200);
    assert.equal((await post("/api/enquiries", payload, "https://untrusted.example")).status, 403);
    assert.equal((await post("/api/enquiries", { ...payload, consent: false })).status, 400);
    const response = await post("/api/enquiries", payload, "https://ekatvabharat.vercel.app");
    assert.equal(response.status, 201);
    const saved = await response.json();
    assert.equal((await database.collection("enquiries").findOne({ id: saved.id })).email, payload.email);
    const retry = await post("/api/enquiries", payload);
    assert.equal((await retry.json()).id, saved.id);
    assert.equal(await database.collection("enquiries").countDocuments(), 1);
    assert.equal(await database.collection("outbox").countDocuments({ status: "pending" }), 1);
    assert.equal((await fetch(base + "/api/admin/overview")).status, 401);
    const authenticated = await post("/api/admin/login", { token: process.env.ADMIN_TOKEN });
    assert.equal(authenticated.status, 200);
    const cookie = authenticated.headers.get("set-cookie").split(";")[0];
    const staff = await fetch(base + "/api/admin/overview", { headers: { cookie } });
    assert.equal(staff.status, 200);
    assert.equal((await staff.json()).enquiries[0].id, saved.id);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await database.dropDatabase();
    await client.close();
    const { closeVercelDatabase } = await import("../../server/vercel.mjs");
    await closeVercelDatabase();
  }
});
