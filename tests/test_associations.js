const {
  User,
  DoctorProfile,
  PatientProfile,
  AvailabilitySlot,
  Appointment
} = require('../src/models');

async function testAssociations() {
  try {
    console.log('Testing associations...');

    // 1. Query Doctor Profiles and their corresponding Users
    const doctors = await DoctorProfile.findAll({
      include: [{ model: User, as: 'user' }]
    });
    console.log(`Fetched ${doctors.length} doctor profiles.`);
    if (doctors.length > 0) {
      console.log(`First Doctor: ${doctors[0].fullName}, Email: ${doctors[0].user.email}`);
    }

    // 2. Query Patient Profiles and their corresponding Users
    const patients = await PatientProfile.findAll({
      include: [{ model: User, as: 'user' }]
    });
    console.log(`Fetched ${patients.length} patient profiles.`);
    if (patients.length > 0) {
      console.log(`First Patient: ${patients[0].fullName}, Email: ${patients[0].user.email}`);
    }

    // 3. Query Doctor availability slots
    if (doctors.length > 0) {
      const firstDoctor = doctors[0];
      const slots = await AvailabilitySlot.findAll({
        where: { doctorId: firstDoctor.id }
      });
      console.log(`Dr. ${firstDoctor.fullName} has ${slots.length} availability slots.`);
    }

    // 4. Query Appointments with full doctor, patient, and slot details
    const appointments = await Appointment.findAll({
      include: [
        { model: DoctorProfile, as: 'doctor' },
        { model: PatientProfile, as: 'patient' },
        { model: AvailabilitySlot, as: 'slot' }
      ]
    });
    console.log(`Fetched ${appointments.length} pre-booked appointments.`);
    appointments.forEach((appt, idx) => {
      console.log(`Appointment ${idx + 1}:`);
      console.log(`  Doctor: ${appt.doctor.fullName}`);
      console.log(`  Patient: ${appt.patient.fullName}`);
      console.log(
        `  Time Slot: ${appt.slot.availableDate} [${appt.slot.startTime} - ${appt.slot.endTime}]`
      );
      console.log(`  Status: ${appt.status}`);
      console.log(`  Notes: ${appt.notes || 'None'}`);
    });

    console.log('All associations and relationships verified successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Association Test Failed:', error);
    process.exit(1);
  }
}

testAssociations();
