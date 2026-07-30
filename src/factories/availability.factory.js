const { faker } = require('@faker-js/faker');

/**
 * Availability Slot factory.
 * Generates non-overlapping working availability slots.
 */
const createSlotsForDoctor = (doctorId, index) => {
  const slots = [];
  const today = new Date();
  const workingHours = [
    { start: '09:00:00', end: '10:00:00' },
    { start: '10:00:00', end: '11:00:00' },
    { start: '11:00:00', end: '12:00:00' },
    { start: '14:00:00', end: '15:00:00' },
    { start: '15:00:00', end: '16:00:00' }
  ];

  // Generate 5 distinct future days slots for this doctor
  for (let dayOffset = 1; dayOffset <= 5; dayOffset++) {
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + dayOffset);
    const dateStr = targetDate.toISOString().split('T')[0];

    const hourIndex = (index + dayOffset) % workingHours.length;
    const selectedHour = workingHours[hourIndex];

    // Exactly 1 slot (20% of the 5 slots) is booked (when dayOffset === 1)
    const isBooked = dayOffset === 1;

    slots.push({
      id: faker.string.uuid(),
      doctorId,
      availableDate: dateStr,
      startTime: selectedHour.start,
      endTime: selectedHour.end,
      isBooked
    });
  }
  return slots;
};

module.exports = {
  createSlotsForDoctor
};
