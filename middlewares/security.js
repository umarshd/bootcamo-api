const helmet = require("helmet");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");
const { sendError } = require("../utils/response");

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

// Bikin pembatas request dengan format error yang sama seperti endpoint lain.
const createLimiter = (options) =>
  rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) =>
      sendError(res, 429, "Too many requests, please try again later"),
    ...options,
  });

// Semua endpoint: 100 request per menit per IP.
const apiLimiter = createLimiter({ windowMs: 60 * 1000, limit: 100 });

// Login: 5 kali GAGAL per 15 menit per IP. Login sukses tidak dihitung.
const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
});

module.exports = {
  securityHeaders: helmet(),
  corsPolicy: cors({ origin: allowedOrigins }),
  apiLimiter,
  loginLimiter,
};
