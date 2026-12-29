const { sequelize } = require("../config/database");
const { DataTypes } = require("sequelize");

const ModelStudent = sequelize.define(
  "enrollments",
  {
    enrollment_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    student_id: DataTypes.INTEGER,
    class_id: DataTypes.INTEGER,
    enrolled_at: DataTypes.DATE,
    score: DataTypes.INTEGER,
  },
  { timestamps: false },
);

module.exports = ModelStudent;
