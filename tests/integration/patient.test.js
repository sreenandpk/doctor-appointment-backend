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

describe('Patient Module Integration Tests', () => {
  let patient1Token;
  let patient2Token;
  let doctorToken;

  let patient1Profile;
  let doctor1Profile;

  beforeAll(async () => {
    // Authenticate users
    const pat1Auth = await loginUser('patient1@example.com', 'password123');
    patient1Token = pat1Auth.accessToken;

    const pat2Auth = await loginUser('patient2@example.com', 'password123');
    patient2Token = pat2Auth.accessToken;

    const docAuth = await loginUser('doctor1@example.com', 'password123');
    doctorToken = docAuth.accessToken;

    // Fetch corresponding profiles
    const pat1User = await User.findOne({ where: { email: 'patient1@example.com' } });
    patient1Profile = await PatientProfile.findOne({ where: { userId: pat1User.id } });

    const docUser = await User.findOne({ where: { email: 'doctor1@example.com' } });
    doctor1Profile = await DoctorProfile.findOne({ where: { userId: docUser.id } });
  });

  beforeEach(async () => {
    await AvailabilitySlot.destroy({ where: {} });
  });

  describe('Doctor Search and Details', () => {
    let testSlot;

    beforeEach(async () => {
      testSlot = await AvailabilitySlot.create({
        doctorId: doctor1Profile.id,
        availableDate: '2026-09-10',
        startTime: '09:00:00',
        endTime: '10:00:00',
        isBooked: false
      });
    });

    it('should allow patient to list/search doctors with default sorting and pagination', async () => {
      const res = await request(app)
        .get(
          `/api/v1/patient/doctors?page=1&limit=10&name=${encodeURIComponent(doctor1Profile.fullName)}`
        )
        .set('Authorization', `Bearer ${patient1Token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.currentPage).toBe(1);

      const doc = res.body.data.find((d) => d.id === doctor1Profile.id);
      expect(doc).toBeDefined();
      expect(doc.fullName).toBe(doctor1Profile.fullName);
      expect(doc.specialization).toBe(doctor1Profile.specialization);
      expect(doc.nextAvailableDate).toBe('2026-09-10');
    });

    it('should support filtering doctors by partial name', async () => {
      const res = await request(app)
        .get(
          `/api/v1/patient/doctors?name=${encodeURIComponent(doctor1Profile.fullName.substring(4, 9))}`
        )
        .set('Authorization', `Bearer ${patient1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      const doc = res.body.data.find((d) => d.id === doctor1Profile.id);
      expect(doc).toBeDefined();
      expect(doc.fullName).toBe(doctor1Profile.fullName);
    });

    it('should support filtering doctors by specialization', async () => {
      const res = await request(app)
        .get(`/api/v1/patient/doctors?specialization=${doctor1Profile.specialization}`)
        .set('Authorization', `Bearer ${patient1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].specialization).toBe(doctor1Profile.specialization);
    });

    it('should support filtering doctors by available date', async () => {
      const res = await request(app)
        .get('/api/v1/patient/doctors?availableDate=2026-09-10')
        .set('Authorization', `Bearer ${patient1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].nextAvailableDate).toBe('2026-09-10');
    });

    it('should return doctor details with only AVAILABLE slots', async () => {
      // Create a booked slot first
      await AvailabilitySlot.create({
        doctorId: doctor1Profile.id,
        availableDate: '2026-09-10',
        startTime: '10:00:00',
        endTime: '11:00:00',
        isBooked: true
      });

      const res = await request(app)
        .get(`/api/v1/patient/doctors/${doctor1Profile.id}`)
        .set('Authorization', `Bearer ${patient1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(doctor1Profile.id);
      expect(res.body.availableSlots.length).toBeGreaterThan(0);
      // Confirm the booked slot is NOT present in the slots list
      const bookedFound = res.body.availableSlots.some((s) => s.startTime === '10:00:00');
      expect(bookedFound).toBe(false);
      const availableFound = res.body.availableSlots.some((s) => s.id === testSlot.id);
      expect(availableFound).toBe(true);
    });

    it('should return 404 for doctor details if doctor ID is non-existent', async () => {
      const fakeUuid = '00000000-0000-0000-0000-000000000000';
      const res = await request(app)
        .get(`/api/v1/patient/doctors/${fakeUuid}`)
        .set('Authorization', `Bearer ${patient1Token}`);

      expect(res.status).toBe(404);
    });
  });

  describe('Appointment Booking', () => {
    let testSlot;

    beforeEach(async () => {
      testSlot = await AvailabilitySlot.create({
        doctorId: doctor1Profile.id,
        availableDate: '2026-09-15',
        startTime: '13:00:00',
        endTime: '14:00:00',
        isBooked: false
      });
    });

    it('should book an appointment successfully and update slot status', async () => {
      const res = await request(app)
        .post('/api/v1/patient/appointments')
        .set('Authorization', `Bearer ${patient1Token}`)
        .send({
          doctorId: doctor1Profile.id,
          slotId: testSlot.id
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.status).toBe('BOOKED');

      // Verify DB slot is marked booked
      const dbSlot = await AvailabilitySlot.findByPk(testSlot.id);
      expect(dbSlot.isBooked).toBe(true);
    });

    it('should reject booking if the slot is already booked', async () => {
      await testSlot.update({ isBooked: true });

      const res = await request(app)
        .post('/api/v1/patient/appointments')
        .set('Authorization', `Bearer ${patient1Token}`)
        .send({
          doctorId: doctor1Profile.id,
          slotId: testSlot.id
        });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe('Time slot is already booked');
    });

    it('should reject booking if the slot does not belong to the selected doctor', async () => {
      // Create slot for Doctor 2
      const doc2User = await User.findOne({ where: { email: 'doctor2@example.com' } });
      const doctor2Profile = await DoctorProfile.findOne({ where: { userId: doc2User.id } });

      const doc2Slot = await AvailabilitySlot.create({
        doctorId: doctor2Profile.id,
        availableDate: '2026-09-15',
        startTime: '13:00:00',
        endTime: '14:00:00',
        isBooked: false
      });

      const res = await request(app)
        .post('/api/v1/patient/appointments')
        .set('Authorization', `Bearer ${patient1Token}`)
        .send({
          doctorId: doctor1Profile.id, // doctor 1
          slotId: doc2Slot.id // doctor 2's slot
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Slot does not belong to the selected doctor');
    });
  });

  describe('Appointments List & Details', () => {
    let testAppointment;
    let appointmentSlot;

    beforeEach(async () => {
      appointmentSlot = await AvailabilitySlot.create({
        doctorId: doctor1Profile.id,
        availableDate: '2026-09-20',
        startTime: '15:00:00',
        endTime: '16:00:00',
        isBooked: true
      });

      testAppointment = await Appointment.create({
        doctorId: doctor1Profile.id,
        patientId: patient1Profile.id,
        slotId: appointmentSlot.id,
        appointmentDate: '2026-09-20',
        status: 'BOOKED',
        notes: 'Testing'
      });
    });

    it('should list appointments for the authenticated patient with pagination', async () => {
      const res = await request(app)
        .get('/api/v1/patient/appointments?page=1&limit=5')
        .set('Authorization', `Bearer ${patient1Token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(res.body.pagination.currentPage).toBe(1);
      const appt = res.body.data.find((a) => a.id === testAppointment.id);
      expect(appt).toBeDefined();
      expect(appt.doctorName).toBe(doctor1Profile.fullName);
      expect(appt.appointmentTime).toBe('15:00:00 - 16:00:00');
    });

    it('should return appointment details correctly for the owning patient', async () => {
      const res = await request(app)
        .get(`/api/v1/patient/appointments/${testAppointment.id}`)
        .set('Authorization', `Bearer ${patient1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(testAppointment.id);
      expect(res.body.doctor.fullName).toBe(doctor1Profile.fullName);
      expect(res.body.slot.startTime).toBe('15:00:00');
    });

    it("should block patient from viewing another patient's appointment details", async () => {
      const res = await request(app)
        .get(`/api/v1/patient/appointments/${testAppointment.id}`)
        .set('Authorization', `Bearer ${patient2Token}`);

      expect(res.status).toBe(403);
    });

    it('should block doctor role from patient endpoints', async () => {
      const res = await request(app)
        .get('/api/v1/patient/appointments')
        .set('Authorization', `Bearer ${doctorToken}`);

      expect(res.status).toBe(403);
    });
  });
});
