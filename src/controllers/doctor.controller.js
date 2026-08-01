const doctorService = require('../services/doctor.service');

const formatSlot = (slot) => ({
  id: slot.id,
  doctorId: slot.doctorId,
  date: slot.availableDate,
  startTime: slot.startTime,
  endTime: slot.endTime,
  status: slot.isBooked ? 'BOOKED' : 'AVAILABLE'
});

const createSlot = async (req, res, next) => {
  try {
    const profile = await doctorService.getDoctorProfileByUserId(req.user.id);
    const { date, startTime, endTime } = req.body;
    const slot = await doctorService.createSlot(profile.id, date, startTime, endTime);

    res.status(201).json(formatSlot(slot));
  } catch (error) {
    next(error);
  }
};

const updateSlot = async (req, res, next) => {
  try {
    const profile = await doctorService.getDoctorProfileByUserId(req.user.id);
    const { id } = req.params;
    const { date, startTime, endTime } = req.body;
    const slot = await doctorService.updateSlot(profile.id, id, date, startTime, endTime);

    res.status(200).json(formatSlot(slot));
  } catch (error) {
    next(error);
  }
};

const deleteSlot = async (req, res, next) => {
  try {
    const profile = await doctorService.getDoctorProfileByUserId(req.user.id);
    const { id } = req.params;
    await doctorService.deleteSlot(profile.id, id);

    res.status(200).json({
      message: 'Availability slot deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

const listSlots = async (req, res, next) => {
  try {
    const profile = await doctorService.getDoctorProfileByUserId(req.user.id);
    const { page, limit } = req.query;
    const result = await doctorService.listSlots(profile.id, page, limit);

    const hasNextPage = result.currentPage < result.totalPages;
    const hasPreviousPage = result.currentPage > 1;

    res.status(200).json({
      data: result.slots.map(formatSlot),
      pagination: {
        totalItems: result.totalItems,
        totalPages: result.totalPages,
        currentPage: result.currentPage,
        pageSize: result.pageSize,
        hasNextPage,
        hasPreviousPage
      }
    });
  } catch (error) {
    next(error);
  }
};

const listAppointments = async (req, res, next) => {
  try {
    const profile = await doctorService.getDoctorProfileByUserId(req.user.id);
    const { status, appointmentDate, page, limit } = req.query;

    const result = await doctorService.listAppointments(
      profile.id,
      status,
      appointmentDate,
      page,
      limit
    );

    const formattedAppointments = result.appointments.map((app) => ({
      id: app.id,
      patientName: app.patient ? app.patient.fullName : null,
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
    const profile = await doctorService.getDoctorProfileByUserId(req.user.id);
    const { id } = req.params;
    const appointment = await doctorService.getAppointmentDetail(profile.id, id);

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
      patient: appointment.patient
        ? {
            id: appointment.patient.id,
            fullName: appointment.patient.fullName,
            phone: appointment.patient.phone,
            gender: appointment.patient.gender,
            dateOfBirth: appointment.patient.dateOfBirth,
            createdAt: appointment.patient.createdAt,
            updatedAt: appointment.patient.updatedAt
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
  createSlot,
  updateSlot,
  deleteSlot,
  listSlots,
  listAppointments,
  getAppointmentDetail
};
