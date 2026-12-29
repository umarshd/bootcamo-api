// Test keamanan & daftar class (Day-68), TANPA database.
// Jalankan: npm test

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { Op } = require("sequelize");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const app = require("../app");
const { ModelClass, ModelStudent } = require("../models");
const ModelUser = require("../models/user");
const { checkEnv } = require("../config/env");

let server;
let baseUrl;
let lastArgs;
const original = {
  classes: ModelClass.findAndCountAll,
  students: ModelStudent.findAndCountAll,
  user: ModelUser.findOne,
};

before(async () => {
  ModelClass.findAndCountAll = async (args) => {
    lastArgs = args;
    return { count: 12, rows: [{ class_id: 1, class_name: "SQL Fundamentals" }] };
  };
  ModelStudent.findAndCountAll = async () => ({ count: 0, rows: [] });
  ModelUser.findOne = async () => null;
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}`;
});
after(() => {
  ModelClass.findAndCountAll = original.classes;
  ModelStudent.findAndCountAll = original.students;
  ModelUser.findOne = original.user;
  server.close();
});
beforeEach(() => {
  lastArgs = null;
});

const tokenFor = (role) => jwt.sign({ id: 1, role }, process.env.JWT_SECRET);

const request = async (path, { method = "GET", role, body, headers = {} } = {}) => {
  const res = await fetch(baseUrl + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(role && { authorization: `Bearer ${tokenFor(role)}` }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json() };
};

describe("GET /api/classes", () => {
  test("200 dengan metadata dan hanya class aktif", async () => {
    const { status, body } = await request("/api/classes", { role: "student" });
    assert.equal(status, 200);
    assert.deepEqual(body.data.metadata, { page: 1, per_page: 10, total: 12, total_page: 2 });
    assert.equal(lastArgs.where.is_active, true);
  });

  test("filter, sort, dan pagination diteruskan ke query", async () => {
    await request(
      "/api/classes?category=Data&min_price=1000&max_price=5000&sort=price&order=desc&page=2&per_page=5",
      { role: "student" },
    );
    assert.equal(lastArgs.where.category, "Data");
    assert.equal(lastArgs.where.price[Op.gte], 1000);
    assert.equal(lastArgs.where.price[Op.lte], 5000);
    assert.deepEqual(lastArgs.order[0], ["price", "DESC"]);
    assert.equal(lastArgs.offset, 5);
  });

  for (const query of ["sort=password", "order=random", "page=0", "per_page=0", "per_page=1000", "min_price=9&max_price=1"]) {
    test(`400 untuk ?${query}, database tidak disentuh`, async () => {
      const { status } = await request(`/api/classes?${query}`, { role: "student" });
      assert.equal(status, 400);
      assert.equal(lastArgs, null);
    });
  }

  test("401 untuk detail class tanpa token", async () => {
    assert.equal((await request("/api/classes/1")).status, 401);
  });
});

describe("Data student terkunci", () => {
  test("401 tanpa token", async () => {
    assert.equal((await request("/api/students")).status, 401);
  });
  test("403 untuk role student", async () => {
    assert.equal((await request("/api/students", { role: "student" })).status, 403);
  });
  test("200 untuk mentor (lihat saja)", async () => {
    assert.equal((await request("/api/students", { role: "mentor" })).status, 200);
  });
  test("403 kalau mentor mencoba menghapus", async () => {
    const { status } = await request("/api/students/1", { method: "DELETE", role: "mentor" });
    assert.equal(status, 403);
  });
});

describe("Header, CORS, dan ukuran body", () => {
  test("helmet aktif dan x-powered-by hilang", async () => {
    const { headers } = await request("/api/classes");
    assert.equal(headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.get("x-powered-by"), null);
  });
  test("CORS hanya mengizinkan origin terdaftar", async () => {
    const origin = (process.env.CORS_ORIGINS || "http://localhost:5173").split(",")[0].trim();
    const ok = await request("/api/classes", { headers: { origin } });
    const bad = await request("/api/classes", { headers: { origin: "http://jahat.test" } });
    assert.equal(ok.headers.get("access-control-allow-origin"), origin);
    assert.equal(bad.headers.get("access-control-allow-origin"), null);
  });
  test("413 untuk body lebih dari 10kb", async () => {
    const { status, body } = await request("/api/auth/register", {
      method: "POST",
      body: { full_name: "a".repeat(11 * 1024) },
    });
    assert.equal(status, 413);
    assert.equal(body.message, "Request body too large");
  });
});

describe("Env", () => {
  test("server menolak JWT_SECRET yang pendek", () => {
    const old = { ...process.env };
    Object.assign(process.env, { DB_HOST: "x", DB_USER: "x", DB_NAME: "x", JWT_SECRET: "rahasia" });
    try {
      assert.throws(checkEnv, /minimal 32 karakter/);
    } finally {
      process.env = old;
    }
  });
});

// Paling akhir, karena menghabiskan jatah login untuk IP ini.
describe("Rate limit login", () => {
  test("percobaan gagal ke-6 ditolak dengan 429", async () => {
    const login = () =>
      request("/api/auth/login", {
        method: "POST",
        body: { email: "tidakada@mail.com", password: "salah12345" },
      });
    for (let i = 0; i < 5; i++) assert.equal((await login()).status, 401);
    const { status, body } = await login();
    assert.equal(status, 429);
    assert.equal(body.code, 429);
  });
});
