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
   Run migrations and seed deterministic testing data (10 doctors, 20 patients, availability slots):

   ```bash
   pnpm sequelize-cli db:migrate
   pnpm sequelize-cli db:seed:all
   ```

5. **Start the Development Server:**
   ```bash
   pnpm run dev
   ```
   The server will run on `http://localhost:3000`. You can access the interactive API docs at `http://localhost:3000/api-docs`.

---

## 2. Running Automated Tests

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

## 3. Code Quality & Pre-commit Workflow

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
