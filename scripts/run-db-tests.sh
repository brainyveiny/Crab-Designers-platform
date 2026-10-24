#!/usr/bin/env bash
set -euo pipefail

# ====================================================================
# Crab Designer Platform — CI Database Integration Test Runner
# ====================================================================
# Validates clean schema migration application, triggers, functions,
# and unprivileged RLS security policies against PostgreSQL 16.
# ====================================================================

DB_HOST="${PGHOST:-localhost}"
DB_PORT="${PGPORT:-5432}"
DB_USER="${PGUSER:-postgres}"
DB_NAME="${PGDATABASE:-crab_test}"

echo "==> Waiting for PostgreSQL on ${DB_HOST}:${DB_PORT}..."
until pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER"; do
  sleep 1
done

echo "==> Creating clean database ${DB_NAME}..."
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -c "DROP DATABASE IF EXISTS ${DB_NAME};"
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -c "CREATE DATABASE ${DB_NAME};"

echo "==> Applying Migration 0: Core Schema..."
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "supabase/migrations/20261021000000_core_schema.sql"

echo "==> Applying Migration 1: RLS Policies, Hardening & Security Functions..."
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "supabase/migrations/20261021000001_rls_policies.sql"

echo "==> Applying Migration 2: Ventures, Scoped Roles & RBAC Foundation..."
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "supabase/migrations/20261021000002_ventures_and_rbac.sql"

echo "==> Applying Migration 3: Submissions & Creator Domain Foundation..."
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "supabase/migrations/20261021000003_submissions_domain.sql"

echo "==> Applying Migration 4: Submission Review Notes & Creator Data Isolation..."
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "supabase/migrations/20261021000004_submission_review_notes.sql"

echo "==> Applying Migration 5: Company Pulse & Strategic Objectives Foundation..."
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "supabase/migrations/20261021000005_company_pulse_and_strategy.sql"

echo "==> Executing Automated Security & Boundary Verification Suite..."
PGPASSWORD="${PGPASSWORD:-postgres}" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "scripts/verify-m3-security.sql"

echo "==> ALL DATABASE INTEGRATION & RLS SECURITY TESTS PASSED SUCCESSFULLY."
