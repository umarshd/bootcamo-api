const { sendError } = require("../utils/response");

// Route tidak ditemukan → 404 dengan format JSON yang sama.
const notFound = (req, res) =>
  sendError(res, 404, `Route ${req.method} ${req.originalUrl} not found`);

// Penangkap error terakhir. Express 5 otomatis meneruskan error dari
// handler async ke sini, jadi controller tidak perlu try/catch.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  // Body JSON rusak (dari express.json())
  if (err.type === "entity.parse.failed") {
    return sendError(res, 400, "Invalid JSON body");
  }

  // Body lebih besar dari batas express.json({ limit })
  if (err.type === "entity.too.large") {
    return sendError(res, 413, "Request body too large");
  }

  // Error validasi / constraint dari Sequelize
  if (
    err.name === "SequelizeValidationError" ||
    err.name === "SequelizeUniqueConstraintError"
  ) {
    const errors = err.errors.map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(
      res,
      400,
      errors[0]?.message ?? "Validation error",
      errors,
    );
  }

  if (err.name === "SequelizeForeignKeyConstraintError") {
    return sendError(res, 400, "Related data not found");
  }

  console.error(err);
  // Jangan bocorkan detail error internal ke client.
  return sendError(
    res,
    err.status ?? 500,
    err.expose ? err.message : "Internal server error",
  );
};

module.exports = { notFound, errorHandler };
