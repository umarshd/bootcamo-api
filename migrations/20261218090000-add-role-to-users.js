// npx sequelize-cli migration:generate --name add-role-to-users
// npx sequelize-cli db:migrate

"use strict";

// Menambah kolom `role` ke tabel users.
// User lama otomatis mendapat role "student" (dari defaultValue).
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "role", {
      type: Sequelize.ENUM("admin", "mentor", "student"),
      allowNull: false,
      defaultValue: "student",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "role");
  },
};
