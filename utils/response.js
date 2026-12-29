// Helper format respons API. Semua respons berbentuk { code, message, data }.

const formatResponse = (code, message, data) => ({ code, message, data });

// Kirim respons sukses. Status code cukup ditulis sekali.
const sendSuccess = (res, data, message = "Success", code = 200) =>
  res.status(code).json(formatResponse(code, message, data));

// Kirim respons error. `errors` berisi detail (mis. daftar error per field).
const sendError = (res, code, message, errors = []) =>
  res.status(code).json(formatResponse(code, message, errors));

module.exports = { formatResponse, sendSuccess, sendError };
