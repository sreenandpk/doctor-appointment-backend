const validateSlotPayload = (req, res, next) => {
  const { date, startTime, endTime } = req.body;
  const errors = [];

  // Validate Date
  if (!date) {
    errors.push({ field: 'date', message: 'Date is required' });
  } else {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      errors.push({ field: 'date', message: 'Invalid date format (expected YYYY-MM-DD)' });
    } else {
      const dateParts = date.split('-');
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10);
      const day = parseInt(dateParts[2], 10);
      const parsedDate = new Date(year, month - 1, day);
      const isValidDate =
        parsedDate.getFullYear() === year &&
        parsedDate.getMonth() + 1 === month &&
        parsedDate.getDate() === day;

      if (!isValidDate) {
        errors.push({ field: 'date', message: 'Date cannot be invalid' });
      }
    }
  }

  // Helper to validate Time format and components
  const isValidTimeFormat = (timeStr) => {
    const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;
    if (!timeRegex.test(timeStr)) {
      return false;
    }
    const parts = timeStr.split(':');
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const s = parts[2] ? parseInt(parts[2], 10) : 0;
    return h >= 0 && h < 24 && m >= 0 && m < 60 && s >= 0 && s < 60;
  };

  // Helper to convert time string to seconds since midnight
  const timeToSeconds = (timeStr) => {
    const parts = timeStr.split(':');
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const s = parts[2] ? parseInt(parts[2], 10) : 0;
    return h * 3600 + m * 60 + s;
  };

  // Validate Start Time
  if (!startTime) {
    errors.push({ field: 'startTime', message: 'Start time is required' });
  } else if (!isValidTimeFormat(startTime)) {
    errors.push({
      field: 'startTime',
      message: 'Invalid start time format (expected HH:MM or HH:MM:SS)'
    });
  }

  // Validate End Time
  if (!endTime) {
    errors.push({ field: 'endTime', message: 'End time is required' });
  } else if (!isValidTimeFormat(endTime)) {
    errors.push({
      field: 'endTime',
      message: 'Invalid end time format (expected HH:MM or HH:MM:SS)'
    });
  }

  // Cross-field time relationship verification
  if (startTime && endTime && isValidTimeFormat(startTime) && isValidTimeFormat(endTime)) {
    if (timeToSeconds(startTime) >= timeToSeconds(endTime)) {
      errors.push({ field: 'startTime', message: 'startTime must be less than endTime' });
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
  validateSlotPayload,
  validateQueryParameters,
  validateIdParam
};
