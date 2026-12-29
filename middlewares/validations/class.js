const { rules } = require("../../utils/validator");
const { sendError } = require("../../utils/response");
const ModelClass = require("../../models/class");
const ModelMentor = require("../../models/mentor");

// ---- Schema ----

const classIdParam = {
  id: { label: "Class ID", rules: ["required", "positiveInteger"] },
};

// Kolom yang boleh dipakai untuk sorting (whitelist).
const SORTABLE_COLUMNS = ["class_name", "category", "price", "start_date"];

const classQuery = {
  category: { label: "Category", rules: ["string"] },
  min_price: { label: "Min price", rules: ["nonNegativeInteger"] },
  max_price: { label: "Max price", rules: ["nonNegativeInteger"] },
  sort: { label: "Sort", rules: ["string", rules.oneOf(SORTABLE_COLUMNS)] },
  order: { label: "Order", rules: ["string", rules.oneOf(["asc", "desc"])] },
  page: { label: "Page", rules: ["positiveInteger"] },
  per_page: { label: "Per Page", rules: ["positiveInteger", rules.max(100)] },
};

const classBody = {
  class_name: {
    label: "Class Name",
    rules: ["required", "string", rules.maxLength(255)],
  },
  category: {
    label: "Category",
    rules: ["required", "string", rules.maxLength(255)],
  },
  price: { label: "Price", rules: ["required", "nonNegativeInteger"] },
  start_date: { label: "Start Date", rules: ["required", "date"] },
  mentor_id: { label: "Mentor ID", rules: ["required", "positiveInteger"] },
};

// ---- Middleware yang butuh database ----

// Pastikan min_price tidak lebih besar dari max_price.
const checkPriceRange = (req, res, next) => {
  const { min_price, max_price } = req.validated?.query ?? {};
  if (
    min_price !== undefined &&
    max_price !== undefined &&
    min_price > max_price
  ) {
    return sendError(res, 400, "Min price must not be greater than Max price");
  }
  next();
};

// Cek class ada (dan masih aktif), lalu simpan di req.classData.
const checkClassExists = async (req, res, next) => {
  const { id } = req.validated.params;
  const data = await ModelClass.findOne({
    where: { class_id: id, is_active: true },
    include: [
      {
        model: ModelMentor,
        as: "mentors",
        attributes: ["mentor_id", "full_name"],
      },
    ],
  });
  if (!data) {
    return sendError(res, 404, "Id class not found");
  }
  req.classData = data;
  next();
};

// Cek mentor_id di body ada di tabel mentors.
const checkMentorExists = async (req, res, next) => {
  const { mentor_id } = req.validated.body;
  const mentor = await ModelMentor.findByPk(mentor_id, {
    attributes: ["mentor_id"],
  });
  if (!mentor) {
    return sendError(res, 404, "Mentor not found");
  }
  next();
};

module.exports = {
  classIdParam,
  classQuery,
  classBody,
  checkPriceRange,
  checkClassExists,
  checkMentorExists,
};
