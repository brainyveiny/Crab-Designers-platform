# Crab Designer Platform (`crab-hq`)

Enterprise operating system, initiative workspace, and design decision platform for Crab Inc.

[![CI Status](https://github.com/brainyveiny/Crab-Designers-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/brainyveiny/Crab-Designers-platform/actions/workflows/ci.yml)
[![Node Version](https://img.shields.io/badge/node-20.x%20LTS-brightgreen)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/database-PostgreSQL%2016-blue)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/license-Proprietary-red)]()

---

## 1. Required Software & Supported Versions

| Dependency | Minimum Version | Recommended Version | Verification Command | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Node.js** | `>= 20.9.0` (LTS) | `v20.18.x` | `node -v` | Active Node LTS runtimes supported. |
| **npm** | `>= 10.1.0` | `10.8.x` | `npm -v` | Recommended package manager using `package-lock.json`. |
| **PostgreSQL** | `16.0` | `16.4+` | `psql --version` | Standard relational engine with RLS and `search_path` security. |
| **Supabase CLI** | `>= 1.150.0` | Latest | `supabase --version` | Optional for local Supabase emulator container. |

---

## 2. Dependency Installation

To ensure byte-for-byte reproducibility across development, CI, and production:

```bash
# Clone the repository
git clone https://github.com/brainyveiny/Crab-Designers-platform.git
cd Crab-Designers-platform

# Install exact dependencies from lockfile
npm ci
```

> **Security Note:** Do not run `npm install` with unpinned packages or `npm audit fix --force` without testing compatibility, as forced dependency overrides can downgrade React 19 and Next.js 16 dependencies.

---

## 3. Environment Configuration & Variables Reference

Create a `.env.local` file in the repository root:

```bash
cp .env.example .env.local
```

### Environment Variable Matrix

| Variable Name | Exposure | Required? | Default / Synthetic Example | Description & Security Boundary |
| :--- | :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (Client + Server) | **Yes** | `http://localhost:54321` or `https://synth-crab.supabase.co` | Base URL of the Supabase API instance. Validated via Zod (`src/lib/env.ts`). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (Client + Server) | **Yes** | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` | Anonymous public API key subject to strict Row-Level Security (RLS). |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Optional (Admin only) | `secret-service-key-do-not-leak` | **CRITICAL:** Bypasses RLS. Never prefix with `NEXT_PUBLIC_`. Excluded from client builds. |
| `GITHUB_CLIENT_ID` | **Server-Only** | Optional (Live OAuth) | `Iv1.8a92...` | GitHub OAuth App client ID. |
| `GITHUB_CLIENT_SECRET` | **Server-Only** | Optional (Live OAuth) | `ghs_secret...` | GitHub OAuth App client secret. Kept strictly server-side. |
| `GITHUB_WEBHOOK_SECRET` | **Server-Only** | Optional (Webhooks) | `min_32_bytes_webhook_secret...` | Webhook HMAC-SHA256 verification secret. |
| `INTEGRATION_STATE_SECRET` | **Server-Only** | Optional (OAuth CSRF) | `crab_default_state_secret_32bytes!!` | Secret for signing OAuth CSRF state tokens. |
| `DATABASE_URL` | **Server-Only** | Optional (Direct DB/CI) | `postgres://postgres:postgres@localhost:54322/postgres` | Direct PostgreSQL connection string used for migration scripts and CI test containers. |
| `PORT` | Local runtime | Optional | `3000` | Port for the local Next.js development server. |

> **Security Rule:** Never commit real API keys, service-role tokens, or production passwords to version control. The application automatically falls back to secure synthetic data in development if database variables are unconfigured.

---

## 4. Starting the Database & Applying Migrations

### Option A: Local Supabase CLI (Recommended for Development)

```bash
# Initialize and start local Supabase container stack (PostgreSQL, Auth, PostgREST)
supabase start

# Apply all forward migrations and reference seed data
supabase db reset
```

### Option B: Native PostgreSQL 16 (Local or CI Container)

You can apply the forward migrations directly using standard `psql`:

```bash
# 1. Apply core relational schema (tables, foreign keys, indexes, anti-self-loop constraints)
psql -d crab_platform -f supabase/migrations/20261021000000_core_schema.sql

# 2. Apply Row-Level Security policies, triggers, and immutable audit log protection
psql -d crab_platform -f supabase/migrations/20261021000001_rls_policies.sql

# 3. Populate deterministic seed data (synthetic companies, projects, work items, and users)
psql -d crab_platform -f supabase/seed.sql
```

---

## 5. Verification & Test Execution Suite

Crab Designer Platform maintains an automated quality gate verifying code style, type soundness, security vectors, and production compilation.

```bash
# 1. Code Style & Lint Hygiene (Zero ESLint warnings permitted)
npm run lint

# 2. TypeScript Typecheck
npx tsc --noEmit

# 3. Unit & Integration Test Suite (159 Vitest tests across 16 test files)
npm test

# 4. Database Security Threat Vector Test Suite (Executes under unprivileged app user)
./scripts/run-db-tests.sh

# 5. Next.js Turbopack Production Build (Compiles Edge proxy, routes, and loading boundaries)
npm run build
```

---

## 6. Starting the Application Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

- Default authenticated test accounts:
  - **Founder:** `alex@crab.inc` (Full workspace administration)
  - **Manager / Project Lead:** `sarah@crab.inc` (Project lead & contributor management)
  - **Contributor:** `elena@crab.inc` (Work items, private notes, and metrics)

---

## 7. Supabase Auth & Email Delivery Configuration

When connecting to a real hosted Supabase project:

1. **Authentication Providers:** Enable **Email / Password** and **Magic Link (OTP)** under *Authentication -> Providers*.
2. **Redirect URLs:** Add `http://localhost:3000/**` to allowed redirect URLs in the Supabase Dashboard.
3. **Custom SMTP Provider:** Supabase's default email service is rate-limited to 3 emails per hour for development. For pilot/production operation, configure a dedicated SMTP provider (e.g., AWS SES, Resend, or SendGrid) in *Project Settings -> Authentication -> SMTP Settings*.

---

## 8. Remote vs. Local Configuration Boundaries

| Feature | Local / Synthetic Execution | Hosted / Remote Requirement |
| :--- | :--- | :--- |
| **Authentication** | Demo session proxy fallback or local Supabase Auth container | Hosted Supabase Auth service |
| **RLS Enforcement** | Local PostgreSQL 16 engine with full policy parity | Hosted Supabase PostgreSQL instance |
| **Transactional Audit Trails** | Validated via DAL and PostgreSQL `audit_logs` triggers | Hosted database instance |
| **Email Delivery (Magic Link)** | Logged locally to terminal or Supabase Inbucket emulator (`http://localhost:54324`) | Remote SMTP provider (Resend, SES, Postmark) |
| **Custom Domains & SSL** | `localhost:3000` | Cloudflare / Vercel Edge Network |

---

## 9. Resetting Disposable Development Data

To safely wipe and re-seed the local development database without affecting remote infrastructure:

```bash
# Using Supabase CLI:
supabase db reset

# Using bash migration test harness:
./scripts/run-db-tests.sh
```

---

## 10. Platform Architecture & Documentation Reference

- **[Product Architecture & Operator Guide (Authoritative)](docs/PRODUCT_GUIDE.md)**
- [Phase 1 Authoritative Roadmap](docs/implementation/phase-1-authoritative-roadmap.md)
- [Phase 1 Dependency Matrix](docs/implementation/phase-1-dependency-matrix.md)
- [Phase 1 Progress Tracker](docs/implementation/phase-1-progress.md)
- [Milestone 3 Security Review](docs/implementation/milestone-3-verification.md)
- [Milestone 4 Integration Review](docs/implementation/milestone-4-integration-review.md)
- [Milestone 5 Verification Report](docs/implementation/milestone-5-verification.md)
- [Milestone 6 Verification Report](docs/implementation/milestone-6-verification.md)
- [Phase 1 Readiness Assessment](docs/implementation/phase-1-readiness-assessment.md)
