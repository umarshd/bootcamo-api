const { sequelize } = require("../config/database");
const { DataTypes } = require("sequelize");

const ModelStudent = sequelize.define(
  "payments",
  {
    payment_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    enrollment_id: DataTypes.INTEGER,
    amount: DataTypes.DECIMAL(12, 2),
    paid_at: DataTypes.DATEONLY,
    method: DataTypes.STRING,
  },
  { timestamps: false },
);

module.exports = ModelStudent;
