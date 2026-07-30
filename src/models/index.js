const sequelize = require('../config/database');
const User = require('./User');
const DoctorProfile = require('./DoctorProfile');
const PatientProfile = require('./PatientProfile');
const AvailabilitySlot = require('./AvailabilitySlot');
const Appointment = require('./Appointment');
const RefreshToken = require('./RefreshToken');

// Define associations

// 1. User <-> DoctorProfile (1:1)
User.hasOne(DoctorProfile, { foreignKey: 'user_id', as: 'doctorProfile', onDelete: 'CASCADE' });
DoctorProfile.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// 2. User <-> PatientProfile (1:1)
User.hasOne(PatientProfile, { foreignKey: 'user_id', as: 'patientProfile', onDelete: 'CASCADE' });
PatientProfile.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// 3. User <-> RefreshToken (1:N)
User.hasMany(RefreshToken, { foreignKey: 'user_id', as: 'refreshTokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// 4. DoctorProfile <-> AvailabilitySlot (1:N)
DoctorProfile.hasMany(AvailabilitySlot, {
  foreignKey: 'doctor_id',
  as: 'availabilitySlots',
  onDelete: 'CASCADE'
});
AvailabilitySlot.belongsTo(DoctorProfile, { foreignKey: 'doctor_id', as: 'doctor' });

// 5. DoctorProfile <-> Appointment (1:N)
DoctorProfile.hasMany(Appointment, {
  foreignKey: 'doctor_id',
  as: 'appointments',
  onDelete: 'RESTRICT'
});
Appointment.belongsTo(DoctorProfile, { foreignKey: 'doctor_id', as: 'doctor' });

// 6. PatientProfile <-> Appointment (1:N)
PatientProfile.hasMany(Appointment, {
  foreignKey: 'patient_id',
  as: 'appointments',
  onDelete: 'RESTRICT'
});
Appointment.belongsTo(PatientProfile, { foreignKey: 'patient_id', as: 'patient' });

// 7. AvailabilitySlot <-> Appointment (1:1)
AvailabilitySlot.hasOne(Appointment, {
  foreignKey: 'slot_id',
  as: 'appointment',
  onDelete: 'RESTRICT'
});
Appointment.belongsTo(AvailabilitySlot, { foreignKey: 'slot_id', as: 'slot' });

module.exports = {
  sequelize,
  User,
  DoctorProfile,
  PatientProfile,
  AvailabilitySlot,
  Appointment,
  RefreshToken
};
