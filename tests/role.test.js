// Test authenticate (cek token) & authorize (cek role) di /api/classes.
// Semua kasus di sini berhenti di middleware, jadi tidak butuh database.
// Jalankan: npm test

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const app = require("../app");

let server;
let baseUrl;
before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}/api/classes`;
});
after(() => server.close());

const tokenFor = (role, options = { expiresIn: "1h" }) =>
  jwt.sign({ id: 1, role }, process.env.JWT_SECRET, options);

const request = async (method, path, token) => {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(baseUrl + path, { method, headers, body: method === "GET" ? undefined : "{}" });
  return { status: res.status, body: await res.json() };
};

describe("authenticate", () => {
  test("401 kalau tidak kirim token", async () => {
    const { status, body } = await request("GET", "/");
    assert.equal(status, 401);
    assert.equal(body.message, "Token is required");
  });

  test("401 kalau token palsu", async () => {
    const fake = jwt.sign({ id: 1, role: "admin" }, "secret-lain");
    const { status, body } = await request("GET", "/", fake);
    assert.equal(status, 401);
    assert.equal(body.message, "Invalid token");
  });

  test("401 kalau token sudah expired", async () => {
    const expired = tokenFor("admin", { expiresIn: -10 });
    const { status, body } = await request("GET", "/", expired);
    assert.equal(status, 401);
    assert.equal(body.message, "Token expired");
  });
});

describe("authorize", () => {
  test("403 kalau student mencoba menambah class", async () => {
    const { status } = await request("POST", "/", tokenFor("student"));
    assert.equal(status, 403);
  });

  test("403 kalau mentor mencoba menghapus class", async () => {
    const { status } = await request("DELETE", "/1", tokenFor("mentor"));
    assert.equal(status, 403);
  });

  test("403 kalau student mencoba menghapus class", async () => {
    const { status, body } = await request("DELETE", "/1", tokenFor("student"));
    assert.equal(status, 403);
    assert.equal(body.message, "You don't have permission to access this");
  });

  test("admin lolos authorize (sampai ke validasi body → 400, bukan 403)", async () => {
    const { status } = await request("POST", "/", tokenFor("admin"));
    assert.equal(status, 400);
  });
});
