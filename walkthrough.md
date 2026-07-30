# Walkthrough - Doctor & Patient Modules & Code Quality Implementation

This walkthrough summarizes the implementation details and verification results for the Doctor Module, Patient Module, and Code Quality infrastructures.

---

## 1. Directory Structure

The following files were created for the Doctor and Patient Modules:

```text
src/
├── controllers/
│   ├── doctor.controller.js      # Doctor profile lookups, slot creation, and appointment queries
│   └── patient.controller.js     # Patient doctor searches, detail listings, and transactional bookings
├── services/
│   ├── doctor.service.js         # Availability slot CRUD, overlaps check, and appointment detail loading
│   └── patient.service.js        # Doctor search logic, available slots filtering, and transactional booking locks
├── validators/
│   ├── doctor.validator.js       # Input payload format schemas and bounds checks for slots
│   └── patient.validator.js      # Input validators for doctor search filters and uuid formats
└── routes/
    ├── doctor.routes.js          # Secured doctor endpoints with JSDoc OpenAPI specifications
    └── patient.routes.js         # Secured patient endpoints with JSDoc OpenAPI specifications
```

---

## 2. API Endpoints

### Doctor Module (Path prefix: `/api/v1/doctor`, Role: `DOCTOR`)

- **`POST /availability`:** Creates a new availability slot.
- **`GET /availability`:** Lists all availability slots belonging to the authenticated doctor.
- **`PUT /availability/:id`:** Modifies an unbooked slot.
- **`DELETE /availability/:id`:** Removes an unbooked slot.
- **`GET /appointments`:** Lists all appointments booked with the doctor. Supports pagination, sorting, and filtering.
- **`GET /appointments/:id`:** Returns full details of a specific appointment.

### Patient Module (Path prefix: `/api/v1/patient`, Role: `PATIENT`)

- **`GET /doctors`:** Search and filter doctor profiles by name, specialization, or available dates (paginated and sorted).
- **`GET /doctors/:id`:** Retrieve a doctor's profile details along with only their unbooked future availability slots.
- **`POST /appointments`:** Book an appointment for an available slot using a **Sequelize Transaction** with row-level locks (`lock: true`).
- **`GET /appointments`:** Retrieve all appointments booked by the patient (paginated and filtered).
- **`GET /appointments/:id`:** View details of a specific appointment owned by the patient.

---

## 3. Input Validations & Constraints

- **Slot Overlap Verification:** Before creating or updating any slot, the database is queried to ensure no existing records overlap on date and time bounds.
- **Booked Slots Block:** Prevents modifications or deletions of slots where `isBooked` is true.
- **Transactional Booking:** The booking endpoint uses an atomic Sequelize Transaction. It checks slot status, validates doctor profile association, verifies double-booking constraints, and updates status flags. If any check fails, the transaction is completely rolled back.
- **Cross-User Protection:** Validates user roles. Doctors cannot access patient endpoints (and vice-versa). Patients can only view and manage their own appointments.

---

## 4. Automated Verification Results

### Quality Checks

Running `pnpm run quality` executes ESLint and Prettier checks successfully, reporting **0 errors and 0 warnings**:

```text
$ eslint .
$ prettier --check .
Checking formatting...
All matched files use Prettier code style!
```

### Jest Test Suite

Running `pnpm test` executes all unit, integration, and E2E workflow tests successfully, with all 62 test cases passing:

```text
Test Suites: 10 passed, 10 total
Tests:       62 passed, 62 total
Snapshots:   0 total
Time:        39.757 s
```

Overall statement coverage stands at `87.30%`.

- **`tests/integration/patient.test.js`:** Tests doctor searches, specialization and date filters, booking workflow limits, list filtering, and patient role locks.
- **`tests/e2e/patient.workflow.test.js`:** Simulates a patient's complete E2E workflow (login -> doctor search -> detail fetches -> booking -> list checks -> detail checks -> cleaning).
