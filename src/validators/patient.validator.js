const validateDoctorSearchQuery = (req, res, next) => {
  const { page, limit, availableDate, sortBy } = req.query;
  const errors = [];

  if (page) {
    const pageNum = Number(page);
    if (!Number.isInteger(pageNum) || pageNum < 1) {
      errors.push({ field: 'page', message: 'Page must be an integer greater than or equal to 1' });
    }
  }

  if (limit) {
    const limitNum = Number(limit);
    if (!Number.isInteger(limitNum) || limitNum < 1) {
      errors.push({
        field: 'limit',
        message: 'Limit must be an integer greater than or equal to 1'
      });
    }
  }

  if (availableDate) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(availableDate)) {
      errors.push({
        field: 'availableDate',
        message: 'Invalid date format (expected YYYY-MM-DD)'
      });
    } else {
      const dateParts = availableDate.split('-');
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10);
      const day = parseInt(dateParts[2], 10);
      const parsedDate = new Date(year, month - 1, day);
      const isValidDate =
        parsedDate.getFullYear() === year &&
        parsedDate.getMonth() + 1 === month &&
        parsedDate.getDate() === day;

      if (!isValidDate) {
        errors.push({ field: 'availableDate', message: 'Date cannot be invalid' });
      }
    }
  }

  if (sortBy) {
    const validSortFields = ['name', 'specialization'];
    if (!validSortFields.includes(sortBy)) {
      errors.push({
        field: 'sortBy',
        message: `sortBy must be one of: ${validSortFields.join(', ')}`
      });
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        details: errors
      }
    });
  }

  next();
};

const validateBookingPayload = (req, res, next) => {
  const { doctorId, slotId } = req.body;
  const errors = [];
  const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

  if (!doctorId) {
    errors.push({ field: 'doctorId', message: 'Doctor ID is required' });
  } else if (!uuidRegex.test(doctorId)) {
    errors.push({ field: 'doctorId', message: 'Invalid doctorId format (expected UUID)' });
  }

  if (!slotId) {
    errors.push({ field: 'slotId', message: 'Slot ID is required' });
  } else if (!uuidRegex.test(slotId)) {
    errors.push({ field: 'slotId', message: 'Invalid slotId format (expected UUID)' });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        details: errors
      }
    });
  }

  next();
};

const validateQueryParameters = (req, res, next) => {
  const { page, limit, status, appointmentDate } = req.query;
  const errors = [];

  if (page) {
    const pageNum = Number(page);
    if (!Number.isInteger(pageNum) || pageNum < 1) {
      errors.push({ field: 'page', message: 'Page must be an integer greater than or equal to 1' });
    }
  }

  if (limit) {
    const limitNum = Number(limit);
    if (!Number.isInteger(limitNum) || limitNum < 1) {
      errors.push({
        field: 'limit',
        message: 'Limit must be an integer greater than or equal to 1'
      });
    }
  }

  if (status) {
    const validStatuses = ['BOOKED', 'COMPLETED', 'CANCELLED'];
    if (!validStatuses.includes(status)) {
      errors.push({
        field: 'status',
        message: `Status must be one of: ${validStatuses.join(', ')}`
      });
    }
  }

  if (appointmentDate) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(appointmentDate)) {
      errors.push({
        field: 'appointmentDate',
        message: 'Invalid appointment date format (expected YYYY-MM-DD)'
      });
    } else {
      const dateParts = appointmentDate.split('-');
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10);
      const day = parseInt(dateParts[2], 10);
      const parsedDate = new Date(year, month - 1, day);
      const isValidDate =
        parsedDate.getFullYear() === year &&
        parsedDate.getMonth() + 1 === month &&
        parsedDate.getDate() === day;

      if (!isValidDate) {
        errors.push({ field: 'appointmentDate', message: 'Appointment date cannot be invalid' });
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        details: errors
      }
    });
  }

  next();
};

const validateIdParam = (req, res, next) => {
  const { id } = req.params;
  const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

  if (!uuidRegex.test(id)) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        details: [{ field: 'id', message: 'Invalid ID format (expected UUID)' }]
      }
    });
  }

  next();
};

module.exports = {
  validateDoctorSearchQuery,
  validateBookingPayload,
  validateQueryParameters,
  validateIdParam
};
