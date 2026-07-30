const request = require('supertest');
const app = require('../../src/app');
const { User, DoctorProfile, AvailabilitySlot, Appointment } = require('../../src/models');
const { loginUser } = require('../helpers/auth.helper');

describe('E2E Patient Module Workflow Test', () => {
  let token;
  let doctorProfile;
  let slotId;
  let appointmentId;

  beforeAll(async () => {
    // 1. Log in Patient
    const authResult = await loginUser('patient1@example.com', 'password123');
    token = authResult.accessToken;

    const docUser = await User.findOne({ where: { email: 'doctor1@example.com' } });
    doctorProfile = await DoctorProfile.findOne({ where: { userId: docUser.id } });
  });

  beforeEach(async () => {
    await AvailabilitySlot.destroy({ where: {} });
  });

  it('should run the complete Patient E2E workflow', async () => {
    // Step A: Seed availability slot directly (simulating a Doctor creating it)
    console.log('E2E Patient: Seeding slot...');
    const seedSlot = await AvailabilitySlot.create({
      doctorId: doctorProfile.id,
      availableDate: '2026-09-25',
      startTime: '10:00:00',
      endTime: '11:00:00',
      isBooked: false
    });
    slotId = seedSlot.id;

    // Step B: Search Doctors & Verify Presence
    console.log('E2E Patient: Searching doctors...');
    const searchRes = await request(app)
      .get(`/api/v1/patient/doctors?name=${doctorProfile.fullName}&availableDate=2026-09-25`)
      .set('Authorization', `Bearer ${token}`);
    expect(searchRes.status).toBe(200);
    const hasDoc = searchRes.body.data.some((d) => d.id === doctorProfile.id);
    expect(hasDoc).toBe(true);

    // Step C: Get Doctor Details & Confirm slot is listed
    console.log('E2E Patient: Getting doctor details...');
    const detailRes = await request(app)
      .get(`/api/v1/patient/doctors/${doctorProfile.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detailRes.status).toBe(200);
    const hasSlot = detailRes.body.availableSlots.some((s) => s.id === slotId);
    expect(hasSlot).toBe(true);

    // Step D: Book Appointment
    console.log('E2E Patient: Booking appointment...');
    const bookRes = await request(app)
      .post('/api/v1/patient/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorId: doctorProfile.id,
        slotId: slotId
      });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.status).toBe('BOOKED');
    appointmentId = bookRes.body.id;

    // Step E: Get Doctor Details again & Confirm slot is NO LONGER listed (since it is booked)
    console.log('E2E Patient: Getting doctor details again (booked slot hidden)...');
    const detailRes2 = await request(app)
      .get(`/api/v1/patient/doctors/${doctorProfile.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detailRes2.status).toBe(200);
    const hasSlot2 = detailRes2.body.availableSlots.some((s) => s.id === slotId);
    expect(hasSlot2).toBe(false);

    // Step F: List Patient Appointments & Confirm presence
    console.log('E2E Patient: Listing appointments...');
    const listRes = await request(app)
      .get('/api/v1/patient/appointments')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    const hasAppt = listRes.body.data.some((a) => a.id === appointmentId);
    expect(hasAppt).toBe(true);

    // Step G: View Appointment Details
    console.log('E2E Patient: Viewing appointment details...');
    const apptDetailRes = await request(app)
      .get(`/api/v1/patient/appointments/${appointmentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(apptDetailRes.status).toBe(200);
    expect(apptDetailRes.body.id).toBe(appointmentId);
    expect(apptDetailRes.body.doctor.fullName).toBe(doctorProfile.fullName);
    expect(apptDetailRes.body.slot.startTime).toBe('10:00:00');

    // Clean up
    console.log('E2E Patient: Cleaning up...');
    const appt = await Appointment.findByPk(appointmentId);
    if (appt) {
      await appt.destroy();
    }
    const slot = await AvailabilitySlot.findByPk(slotId);
    if (slot) {
      await slot.destroy();
    }
  });
});
