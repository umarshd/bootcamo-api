// Test endpoint /api/auth TANPA database.
// Method model Sequelize (findOne, create) diganti versi palsu berbasis array.
// Jalankan: npm test

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const app = require("../app");
const ModelUser = require("../models/user");

// ---------- Database palsu ----------

let rows = [];
const toInstance = (row) => ({ ...row, toJSON: () => ({ ...row }) });

const original = {};
before(() => {
  for (const m of ["findOne", "create"]) original[m] = ModelUser[m];

  ModelUser.findOne = async ({ where }) => {
    const found = rows.find((r) => r.email === where.email);
    return found ? toInstance(found) : null;
  };
  ModelUser.create = async (values) => {
    const row = { user_id: rows.length + 1, ...values };
    rows.push(row);
    return toInstance(row);
  };
});
after(() => Object.assign(ModelUser, original));

beforeEach(async () => {
  rows = [
    {
      user_id: 1,
      full_name: "Budi Santoso",
      email: "budi@mail.com",
      password: await bcrypt.hash("rahasia123", 4),
      role: "admin",
    },
  ];
});

// ---------- Server & helper request ----------

let server;
let baseUrl;
before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}/api/auth`;
});
after(() => server.close());

const request = async (path, body) => {
  const res = await fetch(baseUrl + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

const validRegister = {
  full_name: "Dodi Pratama",
  email: "dodi@mail.com",
  password: "password123",
  confirm_password: "password123",
};

// ---------- Test ----------

describe("POST /api/auth/register", () => {
  test("201, user tersimpan, password ter-hash dan tidak dikirim ke client", async () => {
    const { status, body } = await request("/register", validRegister);
    assert.equal(status, 201);
    assert.equal(body.message, "User has been created");
    assert.equal(body.data.email, "dodi@mail.com");
    assert.equal(body.data.user_id, 2);
    assert.equal(body.data.password, undefined);

    assert.equal(rows.length, 2);
    assert.notEqual(rows[1].password, "password123");
    assert.ok(await bcrypt.compare("password123", rows[1].password));
  });

  test("email di-trim sebelum dicek dan disimpan", async () => {
    const { status } = await request("/register", {
      ...validRegister,
      email: "  budi@mail.com ",
    });
    assert.equal(status, 409);
  });

  test("409 untuk email yang sudah terdaftar", async () => {
    const { status, body } = await request("/register", {
      ...validRegister,
      email: "budi@mail.com",
    });
    assert.equal(status, 409);
    assert.equal(body.message, "Email already exist");
    assert.equal(rows.length, 1);
  });

  test("400 kalau password dan konfirmasi berbeda", async () => {
    const { status, body } = await request("/register", {
      ...validRegister,
      confirm_password: "beda12345",
    });
    assert.equal(status, 400);
    assert.equal(body.message, "Password and confirm password not match");
  });

  test("400 untuk format email salah", async () => {
    const { status, body } = await request("/register", {
      ...validRegister,
      email: "dodi",
    });
    assert.equal(status, 400);
    assert.equal(body.message, "Email must be a valid email");
  });

  test("400 untuk password kurang dari 8 karakter", async () => {
    const { status, body } = await request("/register", {
      ...validRegister,
      password: "abc",
      confirm_password: "abc",
    });
    assert.equal(status, 400);
    assert.equal(body.message, "Password must be at least 8 characters");
  });

  test("400 berisi semua field wajib yang kosong", async () => {
    const { status, body } = await request("/register", {});
    assert.equal(status, 400);
    assert.deepEqual(
      body.data.map((e) => e.field),
      ["full_name", "email", "password", "confirm_password"],
    );
  });
});

describe("POST /api/auth/login", () => {
  test("200 dan token JWT berisi id dan role user", async () => {
    const { status, body } = await request("/login", {
      email: "budi@mail.com",
      password: "rahasia123",
    });
    assert.equal(status, 200);
    assert.equal(body.message, "Login successfully");
    const payload = jwt.verify(body.data.token, process.env.JWT_SECRET);
    assert.equal(payload.id, 1);
    assert.equal(payload.role, "admin");
  });

  test("401 untuk password salah", async () => {
    const { status, body } = await request("/login", {
      email: "budi@mail.com",
      password: "salah12345",
    });
    assert.equal(status, 401);
    assert.equal(body.message, "Email or Password wrong");
  });

  test("401 dengan pesan yang sama untuk email tidak terdaftar", async () => {
    const { status, body } = await request("/login", {
      email: "tidakada@mail.com",
      password: "rahasia123",
    });
    assert.equal(status, 401);
    assert.equal(body.message, "Email or Password wrong");
  });

  test("400 kalau email/password kosong", async () => {
    const { status } = await request("/login", {});
    assert.equal(status, 400);
  });
});
