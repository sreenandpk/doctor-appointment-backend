'use strict';

const { faker } = require('@faker-js/faker');
const {
  User,
  DoctorProfile,
  PatientProfile,
  AvailabilitySlot,
  Appointment
} = require('../src/models');
const { createDoctorObject } = require('../src/factories/doctor.factory');
const { createPatientObject } = require('../src/factories/patient.factory');
const { createSlotsForDoctor } = require('../src/factories/availability.factory');
const { createAppointmentObject } = require('../src/factories/appointment.factory');

const DEFAULT_PASSWORD_HASH = '$2b$10$QpZBeSvt2DuSTZ3/ZdyGQOfEXYzKC6gJe4L4bhzP188Rq6Y1V2fNO';

module.exports = {
  up: async (_queryInterface) => {
    // 1. Set fixed seed for deterministic seed data generation
    faker.seed(12345);

    const users = [];
    const doctorProfiles = [];
    const patientProfiles = [];
    const availabilitySlots = [];
    const appointments = [];

    // 2. Generate 1,000 Doctor Users and Doctor Profiles
    for (let i = 1; i <= 1000; i++) {
      const { user, profile } = createDoctorObject(i, DEFAULT_PASSWORD_HASH);
      users.push(user);
      doctorProfiles.push(profile);

      // Generate 5 slots per doctor (Total = 5,000 slots)
      const slots = createSlotsForDoctor(profile.id, i);
      availabilitySlots.push(...slots);
    }

    // 3. Generate 1,000 Patient Users and Patient Profiles
    for (let i = 1; i <= 1000; i++) {
      const { user, profile } = createPatientObject(i, DEFAULT_PASSWORD_HASH);
      users.push(user);
      patientProfiles.push(profile);
    }

    // 4. Generate 1,000 appointments connecting booked slots to patients
    const bookedSlots = availabilitySlots.filter((s) => s.isBooked);
    for (let i = 0; i < bookedSlots.length; i++) {
      const slot = bookedSlots[i];
      const patientProfile = patientProfiles[i];
      const appointment = createAppointmentObject(
        slot.doctorId,
        patientProfile.id,
        slot.id,
        slot.availableDate
      );
      appointments.push(appointment);
    }

    // 5. Bulk create using Sequelize models (fast insertion via bulkCreate)
    await User.bulkCreate(users);
    await DoctorProfile.bulkCreate(doctorProfiles);
    await PatientProfile.bulkCreate(patientProfiles);
    await AvailabilitySlot.bulkCreate(availabilitySlots);
    await Appointment.bulkCreate(appointments);
  },

  down: async (queryInterface) => {
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    await Appointment.destroy({ where: {}, force: true });
    await AvailabilitySlot.destroy({ where: {}, force: true });
    await PatientProfile.destroy({ where: {}, force: true });
    await DoctorProfile.destroy({ where: {}, force: true });
    await User.destroy({ where: {}, force: true });
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
  }
};
