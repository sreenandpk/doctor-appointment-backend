const { execSync } = require('child_process');

module.exports = async () => {
  console.log('\n[Jest Global Setup] Preparing test database...');
  process.env.NODE_ENV = 'test';

  try {
    // 1. Create database if not exists
    console.log('[Jest Global Setup] Creating test database if not exists...');
    execSync('npx sequelize-cli db:create --env test', { stdio: 'inherit' });

    // 2. Roll back existing migrations to reset database state completely
    console.log('[Jest Global Setup] Resetting database schema...');
    try {
      execSync('npx sequelize-cli db:migrate:undo:all --env test', { stdio: 'inherit' });
    } catch (e) {
      console.log('[Jest Global Setup] No active migrations to roll back.');
    }

    // 3. Run migrations
    console.log('[Jest Global Setup] Running database migrations...');
    execSync('npx sequelize-cli db:migrate --env test', { stdio: 'inherit' });

    // 4. Run seeders
    console.log('[Jest Global Setup] Running database seeders...');
    execSync('npx sequelize-cli db:seed:all --env test', { stdio: 'inherit' });

    console.log('[Jest Global Setup] Database setup completed successfully!\n');
  } catch (error) {
    console.error('[Jest Global Setup] Failed to prepare test database:', error.message);
    throw error;
  }
};
