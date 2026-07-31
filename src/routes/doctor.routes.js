const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctor.controller');
const doctorValidator = require('../validators/doctor.validator');
const authMiddleware = require('../middleware/auth.middleware');
const authorize = require('../middleware/authorize.middleware');

// Apply doctor authentication and role authorization globally to all routes
router.use(authMiddleware);
router.use(authorize(['DOCTOR']));

/**
 * @openapi
 * /api/v1/doctor/availability:
 *   post:
 *     tags:
 *       - Doctor Availability
 *     summary: Create Availability Slot
 *     description: Create a new availability slot for the authenticated doctor.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *               - startTime
 *               - endTime
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2026-08-01"
 *               startTime:
 *                 type: string
 *                 example: "09:00:00"
 *               endTime:
 *                 type: string
 *                 example: "10:00:00"
 *     responses:
 *       201:
 *         description: Availability slot created successfully.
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
 *                 date:
 *                   type: string
 *                   format: date
 *                 startTime:
 *                   type: string
 *                 endTime:
 *                   type: string
 *                 status:
 *                   type: string
 *                   enum: [AVAILABLE, BOOKED]
 *       400:
 *         description: Validation failed (e.g. invalid date/time format, startTime >= endTime).
 *       409:
 *         description: Slot overlaps with an existing availability slot.
 *   get:
 *     tags:
 *       - Doctor Availability
 *     summary: List Availability Slots
 *     description: Retrieve all availability slots belonging to the authenticated doctor. Supports pagination.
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
 *     responses:
 *       200:
 *         description: List of availability slots with pagination metadata.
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
 *                       doctorId:
 *                         type: string
 *                         format: uuid
 *                       date:
 *                         type: string
 *                         format: date
 *                       startTime:
 *                         type: string
 *                       endTime:
 *                         type: string
 *                       status:
 *                         type: string
 *                         enum: [AVAILABLE, BOOKED]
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
  .route('/availability')
  .post(doctorValidator.validateSlotPayload, doctorController.createSlot)
  .get(doctorController.listSlots);

/**
 * @openapi
 * /api/v1/doctor/availability/{id}:
 *   put:
 *     tags:
 *       - Doctor Availability
 *     summary: Update Availability Slot
 *     description: Modify date or hours of an existing, unbooked availability slot.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Availability Slot ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *               - startTime
 *               - endTime
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2026-08-01"
 *               startTime:
 *                 type: string
 *                 example: "10:30:00"
 *               endTime:
 *                 type: string
 *                 example: "11:30:00"
 *     responses:
 *       200:
 *         description: Availability slot updated successfully.
 *       400:
 *         description: Validation failed or slot is already booked.
 *       403:
 *         description: Access forbidden (cannot modify other doctor's data).
 *       404:
 *         description: Availability slot not found.
 *       409:
 *         description: Slot overlaps with another slot.
 *   delete:
 *     tags:
 *       - Doctor Availability
 *     summary: Delete Availability Slot
 *     description: Remove an unbooked availability slot.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Availability Slot ID
 *     responses:
 *       200:
 *         description: Availability slot deleted successfully.
 *       400:
 *         description: Slot is booked and cannot be deleted.
 *       403:
 *         description: Access forbidden (cannot delete other doctor's data).
 *       404:
 *         description: Availability slot not found.
 */
router
  .route('/availability/:id')
  .put(
    doctorValidator.validateIdParam,
    doctorValidator.validateSlotPayload,
    doctorController.updateSlot
  )
  .delete(doctorValidator.validateIdParam, doctorController.deleteSlot);

/**
 * @openapi
 * /api/v1/doctor/appointments:
 *   get:
 *     tags:
 *       - Doctor Appointments
 *     summary: List Doctor's Appointments
 *     description: Retrieve all appointments booked with the authenticated doctor. Supports pagination, sorting, and filtering.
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
 *         description: Number of records per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [BOOKED, COMPLETED, CANCELLED]
 *         description: Filter by appointment status
 *       - in: query
 *         name: appointmentDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by appointment date (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: List of appointments.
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
 *                       patientName:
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
router.get(
  '/appointments',
  doctorValidator.validateQueryParameters,
  doctorController.listAppointments
);

/**
 * @openapi
 * /api/v1/doctor/appointments/{id}:
 *   get:
 *     tags:
 *       - Doctor Appointments
 *     summary: View Appointment Details
 *     description: Retrieve full details of a specific appointment including the patient profile and availability slot information.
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
 *         description: Appointment details.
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
 *                 patient:
 *                   type: object
 *                 slot:
 *                   type: object
 *       403:
 *         description: Access forbidden (cannot access other doctor's appointments).
 *       404:
 *         description: Appointment not found.
 */
router.get(
  '/appointments/:id',
  doctorValidator.validateIdParam,
  doctorController.getAppointmentDetail
);

module.exports = router;
