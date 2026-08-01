const path = require('path');
const dotenv = require('dotenv');

const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

module.exports = {
  development: {
    username: process.env.DB_USER || 'doctor_user',
    password: process.env.DB_PASSWORD || 'doctor_password',
    database: process.env.DB_NAME || 'doctor_appointment_dev',
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: console.log,
    define: {
      underscored: true,
      timestamps: true
    }
  },
  test: {
    username: process.env.DB_USER || 'doctor_user',
    password: process.env.DB_PASSWORD || 'doctor_password',
    database: process.env.DB_NAME_TEST || 'doctor_appointment_test',
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
    define: {
      underscored: true,
      timestamps: true
    }
  },
  production: {
    username: process.env.MYSQLUSER || process.env.DB_USER,
    password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD,
    database: process.env.MYSQLDATABASE || process.env.DB_NAME,
    host: process.env.MYSQLHOST || process.env.DB_HOST,
    port: process.env.MYSQLPORT || process.env.DB_PORT,
    dialect: 'mysql',
    logging: false,
    define: {
      underscored: true,
      timestamps: true
    }
  }
};
