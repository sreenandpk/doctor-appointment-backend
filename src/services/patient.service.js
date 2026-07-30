const { Op } = require('sequelize');
const {
  sequelize,
  PatientProfile,
  DoctorProfile,
  AvailabilitySlot,
  Appointment
} = require('../models');

class PatientServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.name = 'PatientServiceError';
  }
}

const getPatientProfileByUserId = async (userId) => {
  const profile = await PatientProfile.findOne({ where: { userId } });
  if (!profile) {
    throw new PatientServiceError(404, 'Patient profile not found');
  }
  return profile;
};

const searchDoctors = async (name, specialization, availableDate, sortBy, page, limit) => {
  const pageVal = parseInt(page, 10) || 1;
  const limitVal = parseInt(limit, 10) || 10;
  const offset = (pageVal - 1) * limitVal;

  const where = {};
  if (name) {
    where.fullName = { [Op.like]: `%${name}%` };
  }
  if (specialization) {
    where.specialization = specialization;
  }

  const slotInclude = {
    model: AvailabilitySlot,
    as: 'availabilitySlots',
    required: false,
    attributes: ['availableDate', 'isBooked']
  };

  if (availableDate) {
    slotInclude.where = {
      availableDate,
      isBooked: false
    };
    slotInclude.required = true;
  } else {
    slotInclude.where = {
      isBooked: false
    };
  }

  const order = [];
  if (sortBy === 'specialization') {
    order.push(['specialization', 'ASC']);
  } else {
    order.push(['fullName', 'ASC']);
  }

  const { count, rows } = await DoctorProfile.findAndCountAll({
    where,
    include: [slotInclude],
    order,
    limit: limitVal,
    offset,
    distinct: true
  });

  const todayStr = new Date().toISOString().split('T')[0];

  const doctorsList = rows.map((doctor) => {
    const sortedSlots = (doctor.availabilitySlots || []).filter(
      (s) => !s.isBooked && s.availableDate >= todayStr
    );
    sortedSlots.sort((a, b) => a.availableDate.localeCompare(b.availableDate));
    const nextAvailableDate = sortedSlots[0] ? sortedSlots[0].availableDate : null;

    return {
      id: doctor.id,
      fullName: doctor.fullName,
      specialization: doctor.specialization,
      experienceYears: doctor.experienceYears,
      consultationFee: doctor.consultationFee,
      nextAvailableDate
    };
  });

  return {
    doctors: doctorsList,
    totalItems: count,
    totalPages: Math.ceil(count / limitVal),
    currentPage: pageVal,
    pageSize: limitVal
  };
};

const getDoctorDetail = async (doctorId) => {
  const doctor = await DoctorProfile.findByPk(doctorId);
  if (!doctor) {
    throw new PatientServiceError(404, 'Doctor not found');
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const slots = await AvailabilitySlot.findAll({
    where: {
      doctorId,
      isBooked: false,
      availableDate: { [Op.gte]: todayStr }
    },
    order: [
      ['availableDate', 'ASC'],
      ['startTime', 'ASC']
    ]
  });

  return {
    doctor,
    slots
  };
};

const bookAppointment = async (patientId, doctorId, slotId) => {
  const transaction = await sequelize.transaction();
  try {
    const slot = await AvailabilitySlot.findByPk(slotId, { transaction, lock: true });
    if (!slot) {
      throw new PatientServiceError(404, 'Availability slot not found');
    }

    if (slot.doctorId !== doctorId) {
      throw new PatientServiceError(400, 'Slot does not belong to the selected doctor');
    }

    if (slot.isBooked) {
      throw new PatientServiceError(409, 'Time slot is already booked');
    }

    const existingAppt = await Appointment.findOne({
      where: { patientId, slotId },
      transaction
    });

    if (existingAppt) {
      throw new PatientServiceError(409, 'You have already booked an appointment for this slot');
    }

    const appointment = await Appointment.create(
      {
        doctorId,
        patientId,
        slotId,
        appointmentDate: slot.availableDate,
        status: 'BOOKED'
      },
      { transaction }
    );

    slot.isBooked = true;
    await slot.save({ transaction });

    await transaction.commit();
    return appointment;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const listAppointments = async (patientId, status, appointmentDate, page, limit) => {
  const pageVal = parseInt(page, 10) || 1;
  const limitVal = parseInt(limit, 10) || 10;
  const offset = (pageVal - 1) * limitVal;

  const where = { patientId };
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
        model: DoctorProfile,
        as: 'doctor',
        attributes: ['fullName', 'specialization']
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

const getAppointmentDetail = async (patientId, appointmentId) => {
  const appointment = await Appointment.findByPk(appointmentId, {
    include: [
      {
        model: DoctorProfile,
        as: 'doctor'
      },
      {
        model: AvailabilitySlot,
        as: 'slot'
      }
    ]
  });

  if (!appointment) {
    throw new PatientServiceError(404, 'Appointment not found');
  }

  if (appointment.patientId !== patientId) {
    throw new PatientServiceError(
      403,
      "Access forbidden: Cannot view other patient's appointments"
    );
  }

  return appointment;
};

module.exports = {
  PatientServiceError,
  getPatientProfileByUserId,
  searchDoctors,
  getDoctorDetail,
  bookAppointment,
  listAppointments,
  getAppointmentDetail
};
