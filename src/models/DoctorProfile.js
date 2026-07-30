const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class DoctorProfile extends Model {}

DoctorProfile.init(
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
    specialization: {
      type: DataTypes.STRING,
      allowNull: false
    },
    qualification: {
      type: DataTypes.STRING,
      allowNull: false
    },
    experienceYears: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'experience_years'
    },
    consultationFee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'consultation_fee'
    }
  },
  {
    sequelize,
    modelName: 'DoctorProfile',
    tableName: 'doctor_profiles',
    underscored: true,
    timestamps: true
  }
);

module.exports = DoctorProfile;
