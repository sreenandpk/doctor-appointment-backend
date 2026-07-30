const app = require('./app');
const sequelize = require('./config/database');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    console.log('Verifying database connection to MySQL...');
    // Attempt to connect to the database
    await sequelize.authenticate();
    console.log('MySQL Database connection has been established successfully.');

    // Start listening on the port after connection is established
    app.listen(PORT, () => {
      console.log(
        `Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
      );
    });
  } catch (error) {
    console.error('Fatal: Unable to connect to the database or start the server:');
    console.error(error.message);
    process.exit(1);
  }
}

startServer();
