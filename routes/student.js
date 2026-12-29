const express = require("express");
const router = express.Router();

const controllerStudent = require("../controllers/student");
const { validateRequest } = require("../middlewares/validate");
const {
  studentIdParam,
  studentQuery,
  studentBody,
  checkStudentExists,
} = require("../middlewares/validations/student");
const { authenticate, authorize } = require("../middlewares/auth");

const validateId = [
  validateRequest(studentIdParam, "params"),
  checkStudentExists,
];
const validateBody = validateRequest(studentBody, "body");

// Data student itu data pribadi (email, no HP), jadi semua route wajib login.
router.use(authenticate);

// Lihat data: admin & mentor
router.get(
  "/",
  authorize("admin", "mentor"),
  validateRequest(studentQuery, "query"),
  controllerStudent.getAll,
);
router.get(
  "/:id",
  authorize("admin", "mentor"),
  validateId,
  controllerStudent.getById,
);

// Tambah, ubah, hapus: admin saja
router.post("/", authorize("admin"), validateBody, controllerStudent.store);
router.put(
  "/:id",
  authorize("admin"),
  validateId,
  validateBody,
  controllerStudent.update,
);
router.delete("/:id", authorize("admin"), validateId, controllerStudent.destroy);

module.exports = router;
