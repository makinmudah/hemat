'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Remove the old manual API key column
    await queryInterface.removeColumn('users', 'gemini_api_key_encrypted');

    // Add OAuth token columns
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

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('users', 'gemini_oauth_token_expiry');
    await queryInterface.removeColumn('users', 'gemini_oauth_refresh_token');
    await queryInterface.removeColumn('users', 'gemini_oauth_access_token');

    await queryInterface.addColumn('users', 'gemini_api_key_encrypted', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },
};
