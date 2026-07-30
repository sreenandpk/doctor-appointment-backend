const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Appointment extends Model {}

Appointment.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    doctorId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'doctor_id'
    },
    patientId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'patient_id'
    },
    slotId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'slot_id'
    },
    appointmentDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: 'appointment_date'
    },
    status: {
      type: DataTypes.ENUM('BOOKED', 'COMPLETED', 'CANCELLED'),
      defaultValue: 'BOOKED',
      allowNull: false
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'Appointment',
    tableName: 'appointments',
    underscored: true,
    timestamps: true
  }
);

module.exports = Appointment;
