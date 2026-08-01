const { Op } = require('sequelize');
const { DoctorProfile, AvailabilitySlot, Appointment, PatientProfile } = require('../models');

class DoctorServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.name = 'DoctorServiceError';
  }
}

const getDoctorProfileByUserId = async (userId) => {
  const profile = await DoctorProfile.findOne({ where: { userId } });
  if (!profile) {
    throw new DoctorServiceError(404, 'Doctor profile not found');
  }
  return profile;
};

const createSlot = async (doctorId, date, startTime, endTime) => {
  // Check for overlapping slots for the same doctor
  const overlappingSlot = await AvailabilitySlot.findOne({
    where: {
      doctorId,
      availableDate: date,
      [Op.and]: [{ startTime: { [Op.lt]: endTime } }, { endTime: { [Op.gt]: startTime } }]
    }
  });

  if (overlappingSlot) {
    throw new DoctorServiceError(
      409,
      'Time slot overlaps with an existing availability slot for this doctor'
    );
  }

  const slot = await AvailabilitySlot.create({
    doctorId,
    availableDate: date,
    startTime,
    endTime,
    isBooked: false
  });

  return slot;
};

const updateSlot = async (doctorId, slotId, date, startTime, endTime) => {
  const slot = await AvailabilitySlot.findByPk(slotId);
  if (!slot) {
    throw new DoctorServiceError(404, 'Availability slot not found');
  }

  if (slot.doctorId !== doctorId) {
    throw new DoctorServiceError(403, "Access forbidden: Cannot modify other doctor's slots");
  }

  if (slot.isBooked) {
    throw new DoctorServiceError(400, 'Booked slots cannot be modified');
  }

  // Check for overlapping slots, excluding this slot itself
  const overlappingSlot = await AvailabilitySlot.findOne({
    where: {
      doctorId,
      availableDate: date,
      id: { [Op.ne]: slotId },
      [Op.and]: [{ startTime: { [Op.lt]: endTime } }, { endTime: { [Op.gt]: startTime } }]
    }
  });

  if (overlappingSlot) {
    throw new DoctorServiceError(
      409,
      'Time slot overlaps with an existing availability slot for this doctor'
    );
  }

  slot.availableDate = date;
  slot.startTime = startTime;
  slot.endTime = endTime;
  await slot.save();

  return slot;
};

const deleteSlot = async (doctorId, slotId) => {
  const slot = await AvailabilitySlot.findByPk(slotId);
  if (!slot) {
    throw new DoctorServiceError(404, 'Availability slot not found');
  }

  if (slot.doctorId !== doctorId) {
    throw new DoctorServiceError(403, "Access forbidden: Cannot delete other doctor's slots");
  }

  if (slot.isBooked) {
    throw new DoctorServiceError(400, 'Booked slots cannot be deleted');
  }

  await slot.destroy();
};

const listSlots = async (doctorId, page, limit) => {
  const pageVal = parseInt(page, 10) || 1;
  const limitVal = parseInt(limit, 10) || 10;
  const offset = (pageVal - 1) * limitVal;

  const { count, rows } = await AvailabilitySlot.findAndCountAll({
    where: { doctorId },
    order: [
      ['available_date', 'ASC'],
      ['start_time', 'ASC']
    ],
    limit: limitVal,
    offset
  });

  return {
    slots: rows,
    totalItems: count,
    totalPages: Math.ceil(count / limitVal),
    currentPage: pageVal,
    pageSize: limitVal
  };
};

const listAppointments = async (doctorId, status, appointmentDate, page, limit) => {
  const pageVal = parseInt(page, 10) || 1;
  const limitVal = parseInt(limit, 10) || 10;
  const offset = (pageVal - 1) * limitVal;

  const where = { doctorId };
  if (status) {
    where.status = status;
  }
  if (appointmentDate) {
    where.appointmentDate = appointmentDate;
  }

  const { count, rows } = await Appointment.findAndCountAll({
    where,
    include: [
      {
        model: PatientProfile,
        as: 'patient',
        attributes: ['fullName']
      },
      {
        model: AvailabilitySlot,
        as: 'slot',
        attributes: ['startTime', 'endTime']
      }
    ],
    order: [['appointmentDate', 'ASC']],
    limit: limitVal,
    offset
  });

  return {
    appointments: rows,
    totalItems: count,
    totalPages: Math.ceil(count / limitVal),
    currentPage: pageVal,
    pageSize: limitVal
  };
};

const getAppointmentDetail = async (doctorId, appointmentId) => {
  const appointment = await Appointment.findByPk(appointmentId, {
    include: [
      {
        model: PatientProfile,
        as: 'patient'
      },
      {
        model: AvailabilitySlot,
        as: 'slot'
      }
    ]
  });

  if (!appointment) {
    throw new DoctorServiceError(404, 'Appointment not found');
  }

  if (appointment.doctorId !== doctorId) {
    throw new DoctorServiceError(403, "Access forbidden: Cannot view other doctor's appointments");
  }

  return appointment;
};

module.exports = {
  DoctorServiceError,
  getDoctorProfileByUserId,
  createSlot,
  updateSlot,
  deleteSlot,
  listSlots,
  listAppointments,
  getAppointmentDetail
};
