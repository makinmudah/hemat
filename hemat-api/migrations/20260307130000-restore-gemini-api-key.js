'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.removeColumn('users', 'gemini_oauth_access_token');
    await queryInterface.removeColumn('users', 'gemini_oauth_refresh_token');
    await queryInterface.removeColumn('users', 'gemini_oauth_token_expiry');

    await queryInterface.addColumn('users', 'gemini_api_key_encrypted', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('users', 'gemini_api_key_encrypted');

    await queryInterface.addColumn('users', 'gemini_oauth_access_token', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn('users', 'gemini_oauth_refresh_token', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn('users', 'gemini_oauth_token_expiry', {
      type: Sequelize.DATE,
      allowNull: true,
    });
  },
};
