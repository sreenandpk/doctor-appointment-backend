const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class AvailabilitySlot extends Model {}

AvailabilitySlot.init(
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
    availableDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: 'available_date'
    },
    startTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: 'start_time'
    },
    endTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: 'end_time'
    },
    isBooked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_booked'
    }
  },
  {
    sequelize,
    modelName: 'AvailabilitySlot',
    tableName: 'availability_slots',
    underscored: true,
    timestamps: true
  }
);

module.exports = AvailabilitySlot;
