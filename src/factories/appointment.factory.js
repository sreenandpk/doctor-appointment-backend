const { faker } = require('@faker-js/faker');

/**
 * Appointment entity factory.
 * Links doctor profile, patient profile, and availability slot.
 */
const createAppointmentObject = (doctorId, patientId, slotId, dateStr) => {
  const appointmentStatuses = ['BOOKED', 'BOOKED', 'COMPLETED', 'CANCELLED'];
  const status = faker.helpers.arrayElement(appointmentStatuses);
  const notes = faker.helpers.arrayElement([
    'Routine follow-up.',
    'Consultation regarding medical history.',
    'Regular health checkup.',
    'Follow-up visit.',
    'General consultation.'
  ]);

  return {
    id: faker.string.uuid(),
    doctorId,
    patientId,
    slotId,
    appointmentDate: dateStr,
    status,
    notes
  };
};

module.exports = {
  createAppointmentObject
};
