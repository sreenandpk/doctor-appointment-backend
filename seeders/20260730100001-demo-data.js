'use strict';

// Default credentials for seed data:
// Doctors: doctor1@example.com to doctor10@example.com
// Patients: patient1@example.com to patient20@example.com
// Password for all seeded users: password123 (hashed using bcrypt)
const DEFAULT_PASSWORD_HASH = '$2b$10$QpZBeSvt2DuSTZ3/ZdyGQOfEXYzKC6gJe4L4bhzP188Rq6Y1V2fNO';

function makeUuid(prefix, id) {
  const hexId = id.toString(16).padStart(12, '0');
  return `${prefix}0000000-0000-4000-8000-${hexId}`;
}

const doctorNames = [
  'Alice Smith',
  'Bob Jones',
  'Carol White',
  'David Black',
  'Emma Green',
  'Frank Blue',
  'Grace Yellow',
  'Henry Brown',
  'Irene Pink',
  'Jack Gold'
];
const specializations = [
  'Cardiology',
  'Pediatrics',
  'Dermatology',
  'General Medicine',
  'Orthopedics',
  'Psychiatry',
  'Neurology',
  'Ophthalmology',
  'Gynaecology',
  'ENT'
];
const qualifications = [
  'MD, FACC',
  'MD, FAAP',
  'MD, Board Certified',
  'MD, FACP',
  'MD, FAAOS',
  'MD, FAPA',
  'MD, Board Certified',
  'MD, Board Certified',
  'MD, FACOG',
  'MD, Board Certified'
];
const experienceYears = [15, 8, 12, 10, 14, 9, 11, 7, 13, 6];
const consultationFees = [150.0, 100.0, 120.0, 90.0, 130.0, 110.0, 140.0, 95.0, 125.0, 85.0];

const patientNames = [
  'John Doe',
  'Jane Doe',
  'Michael Johnson',
  'Emily Davis',
  'William Wilson',
  'Olivia Martinez',
  'James Anderson',
  'Sophia Taylor',
  'Benjamin Thomas',
  'Isabella Hernandez',
  'Lucas Moore',
  'Mia Martin',
  'Alexander Jackson',
  'Charlotte Thompson',
  'Daniel White',
  'Amelia Lopez',
  'Matthew Lee',
  'Harper Gonzalez',
  'Joseph Harris',
  'Evelyn Clark'
];
const genders = [
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE',
  'MALE',
  'FEMALE'
];
const dobs = [
  '1990-05-15',
  '1992-08-22',
  '1985-11-30',
  '1988-02-14',
  '1975-07-19',
  '1995-10-05',
  '1980-03-25',
  '1993-12-12',
  '1987-09-09',
  '1991-01-30',
  '1982-06-18',
  '1994-04-27',
  '1978-01-03',
  '1989-10-15',
  '1983-03-08',
  '1996-07-24',
  '1972-12-05',
  '1998-09-17',
  '1981-11-20',
  '1990-02-28'
];

module.exports = {
  up: async (queryInterface) => {
    const now = new Date();

    // Calculate relative future dates for availability slots
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const dayAfter = new Date(today);
    dayAfter.setDate(today.getDate() + 2);
    const threeDaysAfter = new Date(today);
    threeDaysAfter.setDate(today.getDate() + 3);

    const formatDate = (date) => date.toISOString().split('T')[0];
    const tomorrowStr = formatDate(tomorrow);
    const dayAfterStr = formatDate(dayAfter);
    const threeDaysAfterStr = formatDate(threeDaysAfter);

    const users = [];
    const doctorProfiles = [];
    const patientProfiles = [];
    const availabilitySlots = [];
    const appointments = [];

    // 1. Generate 10 Doctors (User IDs 1-10)
    for (let i = 1; i <= 10; i++) {
      users.push({
        id: makeUuid('0', i),
        email: `doctor${i}@example.com`,
        password: DEFAULT_PASSWORD_HASH,
        role: 'DOCTOR',
        is_active: true,
        created_at: now,
        updated_at: now
      });

      doctorProfiles.push({
        id: makeUuid('1', i),
        user_id: makeUuid('0', i),
        full_name: `Dr. ${doctorNames[i - 1]}`,
        specialization: specializations[i - 1],
        qualification: qualifications[i - 1],
        experience_years: experienceYears[i - 1],
        consultation_fee: consultationFees[i - 1],
        created_at: now,
        updated_at: now
      });

      // Generate 3 availability slots per doctor (Slots 1-30)
      const slotIndexBase = (i - 1) * 3;

      // Slot 1: Tomorrow at 09:00 (Booked for Doctors 1-5)
      const isBooked = i <= 5;
      availabilitySlots.push({
        id: makeUuid('3', slotIndexBase + 1),
        doctor_id: makeUuid('1', i),
        available_date: tomorrowStr,
        start_time: '09:00:00',
        end_time: '10:00:00',
        is_booked: isBooked,
        created_at: now,
        updated_at: now
      });

      // Slot 2: Day after tomorrow at 10:00
      availabilitySlots.push({
        id: makeUuid('3', slotIndexBase + 2),
        doctor_id: makeUuid('1', i),
        available_date: dayAfterStr,
        start_time: '10:00:00',
        end_time: '11:00:00',
        is_booked: false,
        created_at: now,
        updated_at: now
      });

      // Slot 3: Three days after at 14:00
      availabilitySlots.push({
        id: makeUuid('3', slotIndexBase + 3),
        doctor_id: makeUuid('1', i),
        available_date: threeDaysAfterStr,
        start_time: '14:00:00',
        end_time: '15:00:00',
        is_booked: false,
        created_at: now,
        updated_at: now
      });
    }

    // 2. Generate 20 Patients (User IDs 11-30, Profile IDs 1-20)
    for (let i = 1; i <= 20; i++) {
      const userIndex = i + 10;
      users.push({
        id: makeUuid('0', userIndex),
        email: `patient${i}@example.com`,
        password: DEFAULT_PASSWORD_HASH,
        role: 'PATIENT',
        is_active: true,
        created_at: now,
        updated_at: now
      });

      patientProfiles.push({
        id: makeUuid('2', i),
        user_id: makeUuid('0', userIndex),
        full_name: patientNames[i - 1],
        phone: `+155501000${i.toString().padStart(2, '0')}`,
        gender: genders[i - 1],
        date_of_birth: dobs[i - 1],
        created_at: now,
        updated_at: now
      });
    }

    // 3. Generate 5 pre-booked appointments for Doctor 1-5 / Patient 1-5
    const appointmentStatuses = ['BOOKED', 'BOOKED', 'BOOKED', 'COMPLETED', 'CANCELLED'];
    const notesList = [
      'Routine cardiovascular follow-up.',
      'Child checkup and vaccination discussion.',
      'Dermatology consultation for skin rash.',
      'General annual checkup.',
      'Orthopedics discussion for joint pain.'
    ];

    for (let i = 1; i <= 5; i++) {
      const slotIndexBase = (i - 1) * 3;
      appointments.push({
        id: makeUuid('4', i),
        doctor_id: makeUuid('1', i),
        patient_id: makeUuid('2', i),
        slot_id: makeUuid('3', slotIndexBase + 1), // References Slot 1 of Doctor i
        appointment_date: tomorrowStr,
        status: appointmentStatuses[i - 1],
        notes: notesList[i - 1],
        created_at: now,
        updated_at: now
      });
    }

    // Insert all data into respective tables
    await queryInterface.bulkInsert('users', users);
    await queryInterface.bulkInsert('doctor_profiles', doctorProfiles);
    await queryInterface.bulkInsert('patient_profiles', patientProfiles);
    await queryInterface.bulkInsert('availability_slots', availabilitySlots);
    await queryInterface.bulkInsert('appointments', appointments);
  },

  down: async (queryInterface) => {
    // Delete all seeded data in reverse dependency order
    await queryInterface.bulkDelete('appointments', null, {});
    await queryInterface.bulkDelete('availability_slots', null, {});
    await queryInterface.bulkDelete('patient_profiles', null, {});
    await queryInterface.bulkDelete('doctor_profiles', null, {});
    await queryInterface.bulkDelete('users', null, {});
  }
};
