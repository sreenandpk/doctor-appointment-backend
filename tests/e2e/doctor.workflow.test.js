const request = require('supertest');
const app = require('../../src/app');
const {
  User,
  DoctorProfile,
  PatientProfile,
  AvailabilitySlot,
  Appointment
} = require('../../src/models');
const { loginUser } = require('../helpers/auth.helper');

describe('E2E Doctor Module Workflow Test', () => {
  let token;
  let doctorProfile;
  let patientProfile;
  let slotId;
  let appointmentId;

  beforeAll(async () => {
    // 1. Log in Doctor
    const authResult = await loginUser('doctor1@example.com', 'password123');
    token = authResult.accessToken;

    const docUser = await User.findOne({ where: { email: 'doctor1@example.com' } });
    doctorProfile = await DoctorProfile.findOne({ where: { userId: docUser.id } });

    const patUser = await User.findOne({ where: { email: 'patient1@example.com' } });
    patientProfile = await PatientProfile.findOne({ where: { userId: patUser.id } });
  });

  it('should run the complete E2E workflow for slot management and appointment details', async () => {
    // Step A: Create availability slot
    console.log('E2E: Creating slot...');
    const createRes = await request(app)
      .post('/api/v1/doctor/availability')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-09-01',
        startTime: '16:00:00',
        endTime: '17:00:00'
      });
    expect(createRes.status).toBe(201);
    slotId = createRes.body.id;

    // Step B: List availability slots & verify presence
    console.log('E2E: Listing slots...');
    const listSlotsRes = await request(app)
      .get('/api/v1/doctor/availability')
      .set('Authorization', `Bearer ${token}`);
    expect(listSlotsRes.status).toBe(200);
    const hasSlot = listSlotsRes.body.data.some((s) => s.id === slotId);
    expect(hasSlot).toBe(true);

    // Step C: Update availability slot
    console.log('E2E: Updating slot...');
    const updateRes = await request(app)
      .put(`/api/v1/doctor/availability/${slotId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-09-01',
        startTime: '16:30:00',
        endTime: '17:30:00'
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.startTime).toBe('16:30:00');

    // Step D: Simulate appointment booking via direct database injection (since patient booking is out of scope)
    console.log('E2E: Injecting test appointment...');
    const dbSlot = await AvailabilitySlot.findByPk(slotId);
    await dbSlot.update({ isBooked: true });

    const appt = await Appointment.create({
      doctorId: doctorProfile.id,
      patientId: patientProfile.id,
      slotId: slotId,
      appointmentDate: '2026-09-01',
      status: 'BOOKED',
      notes: 'E2E Test Note'
    });
    appointmentId = appt.id;

    // Step E: List appointments & verify injected appointment is present
    console.log('E2E: Listing doctor appointments...');
    const listApptRes = await request(app)
      .get('/api/v1/doctor/appointments?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);
    expect(listApptRes.status).toBe(200);
    expect(listApptRes.body.pagination.totalItems).toBeGreaterThan(0);
    const hasAppt = listApptRes.body.data.some((a) => a.id === appointmentId);
    expect(hasAppt).toBe(true);

    // Step F: Get appointment details & verify patient info is included
    console.log('E2E: Viewing appointment details...');
    const detailRes = await request(app)
      .get(`/api/v1/doctor/appointments/${appointmentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.id).toBe(appointmentId);
    expect(detailRes.body.patient.fullName).toBe(patientProfile.fullName);
    expect(detailRes.body.slot.startTime).toBe('16:30:00');

    // Clean up injected appointment and slot
    console.log('E2E: Cleaning up...');
    await appt.destroy();
    await dbSlot.update({ isBooked: false });
    const deleteSlotRes = await request(app)
      .delete(`/api/v1/doctor/availability/${slotId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteSlotRes.status).toBe(200);
  });
});
