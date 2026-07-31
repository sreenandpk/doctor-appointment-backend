const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patient.controller');
const patientValidator = require('../validators/patient.validator');
const authMiddleware = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');

// Apply patient authentication and role authorization globally to all routes
router.use(authMiddleware);
router.use(authorize(['PATIENT']));

/**
 * @openapi
 * /api/v1/patient/doctors:
 *   get:
 *     tags:
 *       - Patient Doctors
 *     summary: Search Doctors
 *     description: Search and filter doctor profiles by name, specialization, or available dates.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: name
 *         schema:
 *           type: string
 *         description: Search by doctor's full name (partial matching)
 *       - in: query
 *         name: specialization
 *         schema:
 *           type: string
 *         description: Filter by specialization
 *       - in: query
 *         name: availableDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter doctors who are available on this date (YYYY-MM-DD)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 10
 *         description: Page limit
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, specialization]
 *           default: name
 *         description: Sort fields
 *     responses:
 *       200:
 *         description: List of doctors matching filters.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         format: uuid
 *                       fullName:
 *                         type: string
 *                       specialization:
 *                         type: string
 *                       experienceYears:
 *                         type: integer
 *                       consultationFee:
 *                         type: string
 *                       nextAvailableDate:
 *                         type: string
 *                         format: date
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     totalItems:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     currentPage:
 *                       type: integer
 *                     pageSize:
 *                       type: integer
 *                     hasNextPage:
 *                       type: boolean
 *                     hasPreviousPage:
 *                       type: boolean
 */
router.get('/doctors', patientValidator.validateDoctorSearchQuery, patientController.searchDoctors);

/**
 * @openapi
 * /api/v1/patient/doctors/{id}:
 *   get:
 *     tags:
 *       - Patient Doctors
 *     summary: Get Doctor Details
 *     description: Retrieve a doctor's profile details along with only their unbooked future availability slots.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Doctor Profile ID
 *     responses:
 *       200:
 *         description: Doctor profile with available slots retrieved successfully.
 *       404:
 *         description: Doctor not found.
 */
router.get('/doctors/:id', patientValidator.validateIdParam, patientController.getDoctorDetail);

/**
 * @openapi
 * /api/v1/patient/appointments:
 *   post:
 *     tags:
 *       - Patient Appointments
 *     summary: Book Appointment
 *     description: Book an appointment for an available time slot. Updates slot status to BOOKED.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - doctorId
 *               - slotId
 *             properties:
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *                 example: "00000000-0000-4000-8000-000000000001"
 *               slotId:
 *                 type: string
 *                 format: uuid
 *                 example: "f9011ba2-b34f-4d9a-a82a-cb28f3918ddf"
 *     responses:
 *       201:
 *         description: Appointment booked successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   format: uuid
 *                 doctorId:
 *                   type: string
 *                   format: uuid
 *                 patientId:
 *                   type: string
 *                   format: uuid
 *                 slotId:
 *                   type: string
 *                   format: uuid
 *                 appointmentDate:
 *                   type: string
 *                   format: date
 *                 status:
 *                   type: string
 *       400:
 *         description: Validation failed or slot does not belong to selected doctor.
 *       404:
 *         description: Slot not found.
 *       409:
 *         description: Slot is already booked or patient already has an appointment on this slot.
 *   get:
 *     tags:
 *       - Patient Appointments
 *     summary: List Patient's Appointments
 *     description: Retrieve all appointments booked by the authenticated patient. Supports pagination, sorting, and filtering.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 10
 *         description: Page limit
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [BOOKED, COMPLETED, CANCELLED]
 *         description: Filter by status
 *       - in: query
 *         name: appointmentDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by appointment date (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: List of appointments retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         format: uuid
 *                       doctorName:
 *                         type: string
 *                       specialization:
 *                         type: string
 *                       appointmentDate:
 *                         type: string
 *                         format: date
 *                       appointmentTime:
 *                         type: string
 *                       status:
 *                         type: string
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     totalItems:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     currentPage:
 *                       type: integer
 *                     pageSize:
 *                       type: integer
 *                     hasNextPage:
 *                       type: boolean
 *                     hasPreviousPage:
 *                       type: boolean
 */
router
  .route('/appointments')
  .post(patientValidator.validateBookingPayload, patientController.bookAppointment)
  .get(patientValidator.validateQueryParameters, patientController.listAppointments);

/**
 * @openapi
 * /api/v1/patient/appointments/{id}:
 *   get:
 *     tags:
 *       - Patient Appointments
 *     summary: View Appointment Details
 *     description: Retrieve full details of a specific appointment including doctor profile and availability slot information.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Appointment ID
 *     responses:
 *       200:
 *         description: Appointment details retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   format: uuid
 *                 doctorId:
 *                   type: string
 *                   format: uuid
 *                 patientId:
 *                   type: string
 *                   format: uuid
 *                 slotId:
 *                   type: string
 *                   format: uuid
 *                 appointmentDate:
 *                   type: string
 *                   format: date
 *                 status:
 *                   type: string
 *                 notes:
 *                   type: string
 *                 createdAt:
 *                   type: string
 *                 updatedAt:
 *                   type: string
 *                 doctor:
 *                   type: object
 *                 slot:
 *                   type: object
 *       403:
 *         description: Access forbidden (cannot view other patient's appointment details).
 *       404:
 *         description: Appointment not found.
 */
router.get(
  '/appointments/:id',
  patientValidator.validateIdParam,
  patientController.getAppointmentDetail
);

module.exports = router;
