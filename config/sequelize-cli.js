// Dipakai oleh sequelize-cli (lihat .sequelizerc). Sumber koneksi tetap config/database.js.
const { db } = require("./database");

module.exports = {
  development: db,
  test: db,
  production: db,
};
