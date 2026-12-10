# Regression environment configuration

The runner deliberately has no default target and does not load `.env`. Supply settings to the `cmd.exe` process after verifying the isolated G1-C environment:

- `CW_REGRESSION_ENV=candidate`
- `CW_REGRESSION_APP_ROOT=<absolute path to the clean validated export>`
- `CW_REGRESSION_BASE_URL=http://127.0.0.1:<new loopback port>`
- `CW_EXPECT_DB_HOST=127.0.0.1`, `CW_EXPECT_DB_PORT=<new published port>`
- `CW_EXPECT_DB_NAME=clinicwise_sec01_g1c_<unique suffix>`
- `CW_EXPECT_DB_ROLE=cw_g1c_app_<unique suffix>`
- `CW_EXPECT_SHADOW_NAME=clinicwise_sec01_g1c_<unique suffix>_shadow`
- `DATABASE_URL`, `MIGRATE_DATABASE_URL`, `SHADOW_DATABASE_URL` supplied by the local secret mechanism; never put them in this repository
- `ENABLE_ECE=false`, `GEMINI_API_KEY` unset or empty (Windows omits empty process variables; whitespace is rejected)
- `CW_ALLOW_DATABASE_MUTATIONS=I_ACCEPT_SYNTHETIC_FIXTURES`
- `CW_NODE24_RUNTIME_ROOT=<portable Node 24.23.0 directory>`
- `CW_EXPECT_LOCK_SHA256=<hash of the validated export lockfile>`
- `CW_ARTIFACT_ROOT=<new external run-artifact directory>`

Every variable is required. The target database name and application role must use the G1-C test namespace. The runner verifies the configured URLs, connected PostgreSQL identity, nine migrations, empty table preconditions, app lock/build identity, and loopback ports before it creates fixtures. It rejects production/recovery names, the baseline/candidate database ports and protected HTTP ports. It does not perform migrations or load credentials from files.
