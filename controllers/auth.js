const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const ModelUser = require("../models/user");
const { sendSuccess, sendError } = require("../utils/response");

const SALT_ROUNDS = 10;

// Hash palsu untuk dibandingkan saat email tidak ditemukan, supaya waktu
// respons login sama saja antara "email salah" dan "password salah"
// (penyerang tidak bisa menebak email mana yang terdaftar dari lamanya respons).
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", SALT_ROUNDS);

// Jangan pernah kirim hash password ke client.
const toPublicUser = (user) => {
  const { password, ...data } = user.toJSON();
  return data;
};

const registration = async (req, res) => {
  const { full_name, email, password } = req.validated.body;

  const hash_password = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await ModelUser.create({
    full_name,
    email,
    password: hash_password,
  });

  sendSuccess(res, toPublicUser(user), "User has been created", 201);
};

const login = async (req, res) => {
  const { email, password } = req.validated.body;

  const user = await ModelUser.findOne({ where: { email } });
  const isMatch = await bcrypt.compare(
    password,
    user ? user.password : DUMMY_HASH,
  );

  if (!user || !isMatch) {
    return sendError(res, 401, "Email or Password wrong");
  }

  // Role ikut disimpan di token, supaya middleware authorize tidak perlu
  // query ke database di setiap request.
  const token = jwt.sign(
    { id: user.user_id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "60m" },
  );

  sendSuccess(res, { token }, "Login successfully", 200);
};

module.exports = {
  registration,
  login,
};
