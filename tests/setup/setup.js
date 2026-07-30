const { sequelize } = require('../../src/models');
const { cleanDatabase } = require('../helpers/db.helper');

beforeAll(async () => {
  await sequelize.authenticate();
});

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await sequelize.close();
});
