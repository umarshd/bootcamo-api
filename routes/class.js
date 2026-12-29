const express = require("express");
const router = express.Router();

const controllerClass = require("../controllers/class");
const { validateRequest } = require("../middlewares/validate");
const {
  classIdParam,
  classQuery,
  classBody,
  checkPriceRange,
  checkClassExists,
  checkMentorExists,
} = require("../middlewares/validations/class");
const { authenticate, authorize } = require("../middlewares/auth");

const validateId = [validateRequest(classIdParam, "params"), checkClassExists];
const validateBody = [validateRequest(classBody, "body"), checkMentorExists];

// Pola: router.METHOD(path, ...middleware, controller)
// Urutan middleware: authenticate (cek token) -> authorize (cek role) -> validasi -> controller

// Lihat data: semua user yang sudah login
router.get(
  "/",
  authenticate,
  validateRequest(classQuery, "query"),
  checkPriceRange,
  controllerClass.getAll,
);
router.get("/:id", authenticate, validateId, controllerClass.getById);

// Tambah & ubah: admin saja
router.post(
  "/",
  authenticate,
  authorize("admin"),
  validateBody,
  controllerClass.store,
);
router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  validateId,
  validateBody,
  controllerClass.update,
);

// Hapus: admin saja
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  validateId,
  controllerClass.destroy,
);

module.exports = router;
