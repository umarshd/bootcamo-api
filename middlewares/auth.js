const jwt = require("jsonwebtoken");
const { sendError } = require("../utils/response");

// Cek token JWT saja (autentikasi), tanpa cek role.
// Client wajib kirim header:  Authorization: Bearer <token>
const authenticate = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return sendError(res, 401, "Token is required");
  }

  try {
    // Payload saat login: { id: user.user_id, role: user.role }
    req.user = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    next();
  } catch (error) {
    const message =
      error.name === "TokenExpiredError" ? "Token expired" : "Invalid token";
    return sendError(res, 401, message);
  }
};

// Cek role (otorisasi). WAJIB dipasang SETELAH authenticate,
// karena membaca req.user yang diisi oleh authenticate.
// Contoh: authorize("admin")  atau  authorize("admin", "mentor")
const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return sendError(res, 403, "You don't have permission to access this");
    }
    next();
  };

module.exports = { authenticate, authorize };
