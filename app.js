const express = require("express");
// routing
const classRoutes = require("./routes/class");
const studentRoutes = require("./routes/student");
const authRoutes = require("./routes/auth");
const { sequelize, checkConnectionDB } = require("./config/database");
const { connectRedis } = require("./config/redis");
const { checkEnv } = require("./config/env");
const {
  securityHeaders,
  corsPolicy,
  apiLimiter,
} = require("./middlewares/security");
const { notFound, errorHandler } = require("./middlewares/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// Dipakai Docker untuk mengecek API dan database masih hidup
app.get("/health", async (req, res) => {
  try {
    await sequelize.authenticate({ logging: false });
    res.json({ code: 200, message: "OK", data: { database: "up" } });
  } catch {
    res.status(503).json({ code: 503, message: "Database down", data: [] });
  }
});

// Urutan penting: penjaga dulu, baru body dibaca, baru route
app.use(securityHeaders);
app.use(corsPolicy);
app.use(apiLimiter);
app.use(express.json({ limit: "10kb" }));

app.use("/api/classes", classRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/auth", authRoutes);

// harus dipasang paling akhir, setelah semua route
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    checkEnv();
    await checkConnectionDB();
    await connectRedis();
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

// Server hanya dijalankan kalau file ini dieksekusi langsung (npm run dev).
// Saat di-require dari test, cukup app-nya saja yang diambil (tanpa DB & listen).
if (require.main === module) {
  startServer();
}

module.exports = app;
