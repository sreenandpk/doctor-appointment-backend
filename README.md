# Doctor Appointment Booking System Backend

A Node.js, Express, and Sequelize backend for managing doctor appointments, featuring JWT authentication with refresh token rotation, token versioning revocation, interactive Swagger/OpenAPI documentation, and a comprehensive Jest/Supertest testing environment.

---

## 1. Setup & Installation

### Prerequisites

- **Node.js:** v22.x or higher
- **pnpm:** Installed globally (Corepack enabled)
- **Docker & Docker Compose:** Installed and running

### Step-by-Step Setup

1. **Clone the repository and install dependencies:**

   ```bash
   pnpm install
   ```

2. **Set up Environment Variables:**

   ```bash
   copy .env.example .env
   ```

3. **Launch Docker Services:**
   Spin up the MySQL 8 and phpMyAdmin instances in the background:

   ```bash
   docker compose up -d
   ```

4. **Initialize Database Schema & Seeder:**
   Run migrations and seed deterministic development data (1,000 doctors, 1,000 patients, 5,000 availability slots, and 1,000 appointments) using factories:

   ```bash
   pnpm exec sequelize-cli db:migrate
   pnpm exec sequelize-cli db:seed:all
   ```

   _Note: Thanks to optimized factories and Sequelize `bulkCreate()`, the entire 10,000+ record seed process completes in approximately **4 to 5 seconds**._

5. **Start the Development Server:**
   ```bash
   pnpm run dev
   ```
   The server will run on `http://localhost:3000`. You can access the interactive API docs at `http://localhost:3000/api-docs`.

---

## 2. Seed Data & Credentials

The seed data generation system is built using the **Factory Pattern** (`src/factories`) powered by `@faker-js/faker` with a deterministic seed (`12345`).

### Factory Directory Map

- `src/factories/doctor.factory.js`: Generates realistic doctor user profiles, emails, medical specialties, and consultation fees.
- `src/factories/patient.factory.js`: Generates patient users and demographics (date of birth, gender, phone).
- `src/factories/availability.factory.js`: Generates 5 unique future availability slots per doctor.
- `src/factories/appointment.factory.js`: Generates appointment slots linked to the 20% of availability slots marked as booked.

### Default Login Credentials

All seeded users share the same default password:

- **Password:** `password123`
- **Doctors:** `doctor1@example.com` to `doctor1000@example.com`
- **Patients:** `patient1@example.com` to `patient1000@example.com`

---

## 3. Running Automated Tests

We use **Jest** and **Supertest** for testing. Before running tests, ensure that you have your test environment `.env.test` file configured.

- **Run the full test suite sequentially (including unit, integration, and E2E):**
  ```bash
  pnpm test
  ```
- **Run unit tests only:**
  ```bash
  pnpm test:unit
  ```
- **Run integration tests only:**
  ```bash
  pnpm test:integration
  ```
- **Run E2E tests only:**
  ```bash
  pnpm test:e2e
  ```
- **Run tests with coverage reporting:**
  ```bash
  pnpm test:coverage
  ```

---

## 4. Code Quality & Pre-commit Workflow

We enforce clean code practices, styling, and static analysis before commits are finalized.

### Quality Tools

- **ESLint:** Code linter using modern Flat Configuration (`eslint.config.js`).
- **Prettier:** Code formatter for standard spacing, quotes, and layouts.
- **EditorConfig:** Global IDE settings.
- **Husky:** Manages Git hooks.
- **lint-staged:** Executes quality scripts only on staged files for speed.

### Initializing Husky Git Hooks

Ensure Husky hooks are registered on your local clone:

```bash
pnpm run prepare
```

### Formatting and Linting Commands

- **Check code styles & syntax errors:**
  ```bash
  pnpm run lint
  ```
- **Auto-fix lint errors:**
  ```bash
  pnpm run lint:fix
  ```
- **Reformat all code files:**
  ```bash
  pnpm run format
  ```
- **Execute combined quality checks (Lint and Format):**
  ```bash
  pnpm run quality
  ```

### Pre-commit Workflow

When you run `git commit`, Husky intercepts the commit and executes `pnpm lint-staged`. It will:

1. Identify all staged `.js` files.
2. Run `eslint --fix` to fix any repairable linting warnings.
3. Run `prettier --write` to automatically format the code.
4. Block the commit and notify you if there are syntax or linting errors that cannot be auto-resolved.
5. Reformat any staged `.json`, `.yaml`, and `.md` files.
