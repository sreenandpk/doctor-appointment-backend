const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class PatientProfile extends Model {}

PatientProfile.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      field: 'user_id'
    },
    fullName: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'full_name'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true
    },
    gender: {
      type: DataTypes.STRING,
      allowNull: true
    },
    dateOfBirth: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      field: 'date_of_birth'
    }
  },
  {
    sequelize,
    modelName: 'PatientProfile',
    tableName: 'patient_profiles',
    underscored: true,
    timestamps: true
  }
);

module.exports = PatientProfile;
