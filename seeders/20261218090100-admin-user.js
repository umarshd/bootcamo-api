"use strict";

// Membuat 1 akun admin awal.
// Register publik selalu menghasilkan role "student", jadi admin pertama
// harus dibuat lewat seeder (atau langsung di database).
require("dotenv").config({ quiet: true });
const bcrypt = require("bcrypt");

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@bootcamp.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin12345";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert("users", [
      {
        full_name: "Administrator",
        email: ADMIN_EMAIL,
        password: await bcrypt.hash(ADMIN_PASSWORD, 10),
        role: "admin",
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("users", { email: ADMIN_EMAIL });
  },
};
