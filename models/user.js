const { sequelize } = require("../config/database");
const { DataTypes } = require("sequelize");

const ModelUser = sequelize.define(
  "users",
  {
    user_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    full_name: {
      type: DataTypes.STRING,
    },
    email: { type: DataTypes.STRING },
    password: { type: DataTypes.STRING },
    role: {
      type: DataTypes.ENUM("admin", "mentor", "student"),
      allowNull: false,
      defaultValue: "student",
    },
  },
  { timestamps: false },
);

module.exports = ModelUser;
