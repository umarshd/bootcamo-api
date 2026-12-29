const { Sequelize } = require("sequelize");

require("dotenv").config({ quiet: true });
const db = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  dialect: "mysql",
  dialectOptions: {
    decimalNumbers: true, // DECIMAL → angka
    // MySQL 8 (caching_sha2_password) butuh RSA public key server saat login
    // pertama setelah restart. Aman untuk DB lokal (localhost/Docker).
    allowPublicKeyRetrieval: true,
  },
};

const sequelize = new Sequelize(db.database, db.username, db.password, {
  host: db.host,
  port: db.port,
  dialect: db.dialect,
  dialectOptions: db.dialectOptions,
});

const checkConnectionDB = async () => {
  try {
    await sequelize.authenticate();
    console.log("Connection has been established successfully.");
  } catch (error) {
    console.error("Unable to connect to the database:", error.message);
    // Lempar ulang supaya startServer gagal dan server tidak jalan tanpa DB.
    throw error;
  }
};

module.exports = { db, sequelize, checkConnectionDB };
