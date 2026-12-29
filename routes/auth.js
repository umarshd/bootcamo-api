const express = require("express");
const { registration, login } = require("../controllers/auth");
const {
  authBody,
  authLoginBody,
  checkConfirmPassword,
  checkUniqueEmail,
} = require("../middlewares/validations/auth");
const { validateRequest } = require("../middlewares/validate");
const { loginLimiter } = require("../middlewares/security");
const router = express.Router();

const validateRegister = [
  validateRequest(authBody, "body"),
  checkConfirmPassword,
  checkUniqueEmail,
];

const validateLogin = [validateRequest(authLoginBody, "body")];

router.post("/register", validateRegister, registration);
router.post("/login", loginLimiter, validateLogin, login);

module.exports = router;
