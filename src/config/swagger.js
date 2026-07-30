const swaggerJSDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
require('dotenv').config();

const port = process.env.PORT || 3000;

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Doctor Appointment Booking System API',
      version: '1.0.0',
      description:
        'REST API for the Doctor Appointment Booking System built with Express, Sequelize, JWT Authentication and MySQL.'
    },
    servers: [
      {
        url: `http://localhost:${port}`,
        description: 'Development Server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token (Bearer <token>)'
        }
      }
    }
  },
  apis: ['./src/routes/*.js', './src/routes/**/*.js'] // Dynamic route discovery
};

const swaggerSpec = swaggerJSDoc(options);

function setupSwagger(app) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.get('/swagger.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
}

module.exports = setupSwagger;
