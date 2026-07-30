const { sequelize } = require('../../src/models');

/**
 * Clean up transactional tables (like refresh tokens, appointments) to ensure isolated test runs.
 */
async function cleanDatabase() {
  const models = sequelize.models;
  
  // Disable foreign key checks before truncating
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  
  // Truncate refresh tokens and appointments
  if (models.RefreshToken) {
    await models.RefreshToken.destroy({ where: {}, truncate: true });
  }
  if (models.Appointment) {
    await models.Appointment.destroy({ where: {}, truncate: true });
  }
  
  // Re-enable foreign key checks
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
}

module.exports = {
  cleanDatabase
};
