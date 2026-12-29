const ModelUser = require("../../models/user");
const { sendError } = require("../../utils/response");
const { rules } = require("../../utils/validator");

const authBody = {
  full_name: {
    label: "Full Name",
    rules: ["required", "string", rules.maxLength(255)],
  },
  email: {
    label: "Email",
    rules: ["required", "string", "email", rules.maxLength(255)],
  },
  password: {
    label: "Password",
    rules: ["required", "string", rules.minLength(8), rules.maxLength(72)],
  },
  confirm_password: {
    label: "Confirm Password",
    rules: ["required", "string"],
  },
};

// Login sengaja tidak memakai minLength: cukup dicek cocok atau tidak.
const authLoginBody = {
  email: {
    label: "Email",
    rules: ["required", "string", "email"],
  },
  password: { label: "Password", rules: ["required", "string"] },
};

// Middleware di bawah dipasang SETELAH validateRequest,
// jadi membaca req.validated.body (sudah di-trim), bukan req.body mentah.

const checkConfirmPassword = (req, res, next) => {
  const { password, confirm_password } = req.validated.body;
  if (password !== confirm_password) {
    return sendError(res, 400, "Password and confirm password not match");
  }
  next();
};

const checkUniqueEmail = async (req, res, next) => {
  const { email } = req.validated.body;
  const exists = await ModelUser.findOne({
    where: { email },
    attributes: ["user_id"],
  });

  if (exists) {
    return sendError(res, 409, "Email already exist");
  }

  next();
};

module.exports = {
  authBody,
  authLoginBody,
  checkConfirmPassword,
  checkUniqueEmail,
};
