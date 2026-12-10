# Reusable ClinicWise regression suite

This suite derives from the certified C2-R1 runner and C3-R3 comparator. The C3-R3 reference profile is sanitized and contains only the two certified 20-case observations, with fixture journals, cleanup identifiers and machine paths omitted. Its provenance and source manifest digest are embedded in `references/c3-r3-reference.json`.

## Prerequisites

- Node `24.23.0`, npm `11.21.3`, local dependencies installed with `npm ci`.
- A clean exported project tree with its current build and Prisma Client.
- A dedicated empty PostgreSQL 16.16 test database with the nine historical migrations already applied. This runner never creates databases, applies migrations, or touches a baseline/candidate/recovery database.
- Application bind and database publication only on loopback, on newly verified ports other than 9002, 54332, 55623, 55624, 19104 and 19105.
- All settings from `config/README.md`, passed through a local secret-aware shell setup. Never save database URLs or passwords in this repository.

## Commands

`npm run test:comparator` executes eleven isolated comparator controls using temporary synthetic observations plus eight environment-preflight rejection controls. It starts no services and creates no database fixtures.

`npm run test:regression` validates the explicit environment and database identity, checks empty preconditions and nine migrations, starts the app from the exported tree on loopback, runs two independent 20-case suites, verifies fixture cleanup, compares both runs with the sanitized C3-R3 reference, and stops the app process it started. Outputs are written only under `CW_ARTIFACT_ROOT`.

The application runner never follows HTTP redirects during requests. T13 requires the approved D1/D1.1 404 behavior; T14 remains `PENDIENTE_MANUAL` and cannot be promoted by the comparator. A node:test exit of zero alone is insufficient: observed cases, database identity, migrations, persistence, cleanup, and comparator compatibility are independently checked.

## Fixture safety and cleanup

Each run uses a unique `g1c-r<index>-<8 hex>` identifier. Fixture creation begins only after the runner verifies the exact loopback URL, connected DB/name/role, required opt-in, empty application tables and migration state. Passwords are generated in memory and are not written to the fixture journal. The cleanup code deletes only journal-owned rows whose IDs and relationships are revalidated. If ownership cannot be proven, cleanup records the item as skipped and validation fails; no global truncate/reset is used.

LF and CRLF environment-file parsing is not used: secrets are passed as process environment values. The environment guard rejects missing, malformed or non-loopback URLs before Prisma is initialized.

## Reversal

Stop only the app child launched by the runner. Do not delete the dedicated test volume automatically. Inspect and clean only fixtures listed in that run's journal after ownership verification. Remove a G1-C test database or volume only through the approved maintenance procedure, never with `migrate reset`, `docker compose down -v`, or Docker prune.
