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

describe('Doctor Module Integration Tests', () => {
  let doctor1Token;
  let doctor2Token;
  let patientToken;

  let doctor1Profile;
  let patientProfile;

  beforeAll(async () => {
    // Authenticate users
    const doc1Auth = await loginUser('doctor1@example.com', 'password123');
    doctor1Token = doc1Auth.accessToken;

    const doc2Auth = await loginUser('doctor2@example.com', 'password123');
    doctor2Token = doc2Auth.accessToken;

    const patAuth = await loginUser('patient1@example.com', 'password123');
    patientToken = patAuth.accessToken;

    // Fetch corresponding profiles
    const doc1User = await User.findOne({ where: { email: 'doctor1@example.com' } });
    doctor1Profile = await DoctorProfile.findOne({ where: { userId: doc1User.id } });

    const patUser = await User.findOne({ where: { email: 'patient1@example.com' } });
    patientProfile = await PatientProfile.findOne({ where: { userId: patUser.id } });
  });

  describe('Availability Management', () => {
    let createdSlotId;

    it('should successfully create a new availability slot for the doctor', async () => {
      const res = await request(app)
        .post('/api/v1/doctor/availability')
        .set('Authorization', `Bearer ${doctor1Token}`)
        .send({
          date: '2026-08-10',
          startTime: '09:00:00',
          endTime: '10:00:00'
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.doctorId).toBe(doctor1Profile.id);
      expect(res.body.date).toBe('2026-08-10');
      expect(res.body.startTime).toBe('09:00:00');
      expect(res.body.endTime).toBe('10:00:00');
      expect(res.body.status).toBe('AVAILABLE');

      createdSlotId = res.body.id;
    });

    it('should return 400 if date is invalid', async () => {
      const res = await request(app)
        .post('/api/v1/doctor/availability')
        .set('Authorization', `Bearer ${doctor1Token}`)
        .send({
          date: '2026-02-31', // invalid date
          startTime: '09:00:00',
          endTime: '10:00:00'
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Validation failed');
    });

    it('should return 400 if startTime is greater than or equal to endTime', async () => {
      const res = await request(app)
        .post('/api/v1/doctor/availability')
        .set('Authorization', `Bearer ${doctor1Token}`)
        .send({
          date: '2026-08-10',
          startTime: '10:00:00',
          endTime: '09:00:00'
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Validation failed');
    });

    it('should return 409 if time slot overlaps with an existing slot', async () => {
      const res = await request(app)
        .post('/api/v1/doctor/availability')
        .set('Authorization', `Bearer ${doctor1Token}`)
        .send({
          date: '2026-08-10',
          startTime: '09:30:00',
          endTime: '10:30:00'
        });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toContain('overlaps');
    });

    it('should allow listing all availability slots for the doctor', async () => {
      const res = await request(app)
        .get('/api/v1/doctor/availability')
        .set('Authorization', `Bearer ${doctor1Token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      const slot = res.body.data.find((s) => s.id === createdSlotId);
      expect(slot).toBeDefined();
      expect(slot.date).toBe('2026-08-10');
    });

    it('should successfully update an existing unbooked availability slot', async () => {
      const res = await request(app)
        .put(`/api/v1/doctor/availability/${createdSlotId}`)
        .set('Authorization', `Bearer ${doctor1Token}`)
        .send({
          date: '2026-08-10',
          startTime: '11:00:00',
          endTime: '12:00:00'
        });

      expect(res.status).toBe(200);
      expect(res.body.startTime).toBe('11:00:00');
      expect(res.body.endTime).toBe('12:00:00');
    });

    it('should block updating slot if it overlaps with another slot', async () => {
      // Create another slot first
      await AvailabilitySlot.create({
        doctorId: doctor1Profile.id,
        availableDate: '2026-08-10',
        startTime: '14:00:00',
        endTime: '15:00:00',
        isBooked: false
      });

      const res = await request(app)
        .put(`/api/v1/doctor/availability/${createdSlotId}`)
        .set('Authorization', `Bearer ${doctor1Token}`)
        .send({
          date: '2026-08-10',
          startTime: '14:30:00',
          endTime: '15:30:00'
        });

      expect(res.status).toBe(409);
    });

    it("should block doctor from modifying another doctor's availability slot", async () => {
      const res = await request(app)
        .put(`/api/v1/doctor/availability/${createdSlotId}`)
        .set('Authorization', `Bearer ${doctor2Token}`)
        .send({
          date: '2026-08-10',
          startTime: '16:00:00',
          endTime: '17:00:00'
        });

      expect(res.status).toBe(403);
    });

    it('should return 400 when trying to modify a booked slot', async () => {
      const bookedSlot = await AvailabilitySlot.create({
        doctorId: doctor1Profile.id,
        availableDate: '2026-08-11',
        startTime: '09:00:00',
        endTime: '10:00:00',
        isBooked: true
      });

      const res = await request(app)
        .put(`/api/v1/doctor/availability/${bookedSlot.id}`)
        .set('Authorization', `Bearer ${doctor1Token}`)
        .send({
          date: '2026-08-11',
          startTime: '09:30:00',
          endTime: '10:30:00'
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Booked slots cannot be modified');
    });

    it('should return 400 when trying to delete a booked slot', async () => {
      const bookedSlot = await AvailabilitySlot.findOne({
        where: { doctorId: doctor1Profile.id, isBooked: true }
      });

      const res = await request(app)
        .delete(`/api/v1/doctor/availability/${bookedSlot.id}`)
        .set('Authorization', `Bearer ${doctor1Token}`);

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Booked slots cannot be deleted');
    });

    it('should successfully delete an unbooked availability slot', async () => {
      const res = await request(app)
        .delete(`/api/v1/doctor/availability/${createdSlotId}`)
        .set('Authorization', `Bearer ${doctor1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Availability slot deleted successfully');
    });

    it('should block patient role from accessing availability management', async () => {
      const res = await request(app)
        .get('/api/v1/doctor/availability')
        .set('Authorization', `Bearer ${patientToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('Appointments API', () => {
    let testAppointment;
    let appointmentSlot;

    beforeEach(async () => {
      appointmentSlot = await AvailabilitySlot.create({
        doctorId: doctor1Profile.id,
        availableDate: '2026-08-20',
        startTime: '10:00:00',
        endTime: '11:00:00',
        isBooked: true
      });

      testAppointment = await Appointment.create({
        doctorId: doctor1Profile.id,
        patientId: patientProfile.id,
        slotId: appointmentSlot.id,
        appointmentDate: '2026-08-20',
        status: 'BOOKED',
        notes: 'Checkup'
      });
    });

    it('should list appointments for the authenticated doctor with pagination', async () => {
      const res = await request(app)
        .get('/api/v1/doctor/appointments?page=1&limit=5')
        .set('Authorization', `Bearer ${doctor1Token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.currentPage).toBe(1);
      expect(res.body.pagination.pageSize).toBe(5);
      expect(res.body.pagination).toHaveProperty('totalItems');

      const appt = res.body.data.find((a) => a.id === testAppointment.id);
      expect(appt).toBeDefined();
      expect(appt.patientName).toBe(patientProfile.fullName);
      expect(appt.appointmentDate).toBe('2026-08-20');
      expect(appt.appointmentTime).toBe('10:00:00 - 11:00:00');
    });

    it('should support filtering appointments by status and date', async () => {
      const res = await request(app)
        .get('/api/v1/doctor/appointments?status=BOOKED&appointmentDate=2026-08-20')
        .set('Authorization', `Bearer ${doctor1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].status).toBe('BOOKED');
    });

    it('should return appointment details correctly for the owning doctor', async () => {
      const res = await request(app)
        .get(`/api/v1/doctor/appointments/${testAppointment.id}`)
        .set('Authorization', `Bearer ${doctor1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(testAppointment.id);
      expect(res.body.patient.fullName).toBe(patientProfile.fullName);
      expect(res.body.slot.startTime).toBe('10:00:00');
      expect(res.body.slot.status).toBe('BOOKED');
    });

    it("should block doctor from viewing another doctor's appointment details", async () => {
      const res = await request(app)
        .get(`/api/v1/doctor/appointments/${testAppointment.id}`)
        .set('Authorization', `Bearer ${doctor2Token}`);

      expect(res.status).toBe(403);
    });

    it('should block patient from accessing appointments lists', async () => {
      const res = await request(app)
        .get('/api/v1/doctor/appointments')
        .set('Authorization', `Bearer ${patientToken}`);

      expect(res.status).toBe(403);
    });
  });
});
