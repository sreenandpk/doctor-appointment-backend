const patientService = require('../services/patient.service');

const searchDoctors = async (req, res, next) => {
  try {
    const { name, specialization, availableDate, sortBy, page, limit } = req.query;
    const result = await patientService.searchDoctors(
      name,
      specialization,
      availableDate,
      sortBy,
      page,
      limit
    );

    res.status(200).json({
      data: result.doctors,
      pagination: {
        totalItems: result.totalItems,
        totalPages: result.totalPages,
        currentPage: result.currentPage,
        pageSize: result.pageSize,
        hasNextPage: result.currentPage < result.totalPages,
        hasPreviousPage: result.currentPage > 1
      }
    });
  } catch (error) {
    next(error);
  }
};

const getDoctorDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { doctor, slots } = await patientService.getDoctorDetail(id);

    res.status(200).json({
      id: doctor.id,
      fullName: doctor.fullName,
      specialization: doctor.specialization,
      qualification: doctor.qualification,
      experienceYears: doctor.experienceYears,
      consultationFee: doctor.consultationFee,
      availableSlots: slots.map((slot) => ({
        id: slot.id,
        date: slot.availableDate,
        startTime: slot.startTime,
        endTime: slot.endTime
      }))
    });
  } catch (error) {
    next(error);
  }
};

const bookAppointment = async (req, res, next) => {
  try {
    const profile = await patientService.getPatientProfileByUserId(req.user.id);
    const { doctorId, slotId } = req.body;
    const appointment = await patientService.bookAppointment(profile.id, doctorId, slotId);

    res.status(201).json({
      id: appointment.id,
      doctorId: appointment.doctorId,
      patientId: appointment.patientId,
      slotId: appointment.slotId,
      appointmentDate: appointment.appointmentDate,
      status: appointment.status
    });
  } catch (error) {
    next(error);
  }
};

const listAppointments = async (req, res, next) => {
  try {
    const profile = await patientService.getPatientProfileByUserId(req.user.id);
    const { status, appointmentDate, page, limit } = req.query;
    const result = await patientService.listAppointments(
      profile.id,
      status,
      appointmentDate,
      page,
      limit
    );

    const formattedAppointments = result.appointments.map((app) => ({
      id: app.id,
      doctorName: app.doctor ? app.doctor.fullName : null,
      specialization: app.doctor ? app.doctor.specialization : null,
      appointmentDate: app.appointmentDate,
      appointmentTime: app.slot ? `${app.slot.startTime} - ${app.slot.endTime}` : null,
      status: app.status
    }));

    res.status(200).json({
      data: formattedAppointments,
      pagination: {
        totalItems: result.totalItems,
        totalPages: result.totalPages,
        currentPage: result.currentPage,
        pageSize: result.pageSize,
        hasNextPage: result.currentPage < result.totalPages,
        hasPreviousPage: result.currentPage > 1
      }
    });
  } catch (error) {
    next(error);
  }
};

const getAppointmentDetail = async (req, res, next) => {
  try {
    const profile = await patientService.getPatientProfileByUserId(req.user.id);
    const { id } = req.params;
    const appointment = await patientService.getAppointmentDetail(profile.id, id);

    res.status(200).json({
      id: appointment.id,
      doctorId: appointment.doctorId,
      patientId: appointment.patientId,
      slotId: appointment.slotId,
      appointmentDate: appointment.appointmentDate,
      status: appointment.status,
      notes: appointment.notes,
      createdAt: appointment.createdAt,
      updatedAt: appointment.updatedAt,
      doctor: appointment.doctor
        ? {
            id: appointment.doctor.id,
            fullName: appointment.doctor.fullName,
            specialization: appointment.doctor.specialization,
            qualification: appointment.doctor.qualification,
            experienceYears: appointment.doctor.experienceYears,
            consultationFee: appointment.doctor.consultationFee,
            createdAt: appointment.doctor.createdAt,
            updatedAt: appointment.doctor.updatedAt
          }
        : null,
      slot: appointment.slot
        ? {
            id: appointment.slot.id,
            date: appointment.slot.availableDate,
            startTime: appointment.slot.startTime,
            endTime: appointment.slot.endTime,
            status: appointment.slot.isBooked ? 'BOOKED' : 'AVAILABLE',
            createdAt: appointment.slot.createdAt,
            updatedAt: appointment.slot.updatedAt
          }
        : null
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchDoctors,
  getDoctorDetail,
  bookAppointment,
  listAppointments,
  getAppointmentDetail
};
