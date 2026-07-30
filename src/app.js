const express = require('express');
const cors = require('cors');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// GET /health Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Doctor Appointment Backend is running'
  });
});

// Auth Routes
const authRoutes = require('./routes/auth.routes');
app.use('/api/v1/auth', authRoutes);

// Doctor Routes
const doctorRoutes = require('./routes/doctor.routes');
app.use('/api/v1/doctor', doctorRoutes);

// Patient Routes
const patientRoutes = require('./routes/patient.routes');
app.use('/api/v1/patient', patientRoutes);

// Swagger Documentation
const setupSwagger = require('./config/swagger');
setupSwagger(app);

// 404 Route handler
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: 'Resource not found'
    }
  });
});

// Global Error Handler
app.use((err, req, res, _next) => {
  console.error('Unhandled Error:', err.stack);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal Server Error'
    }
  });
});

module.exports = app;
