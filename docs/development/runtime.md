# ClinicWise development runtime

## Required and declared versions

- `.node-version` is the exact runtime required for official validation: Node `24.23.0`.
- `package.json#engines.node` declares the supported compatibility line `24.23.x`; this metadata does not select an executable.
- `packageManager` pins npm `11.21.3`; it does not install or activate npm.
- Official validation must pass `npm run runtime:verify`, which checks the running Node executable, npm version, the `npm.cmd` resolved from `PATH`, and a child Node process.

## Updating the runtime pin

Treat Node and npm as a reviewed pair. Update `.node-version`, `engines`, `packageManager`, and the lockfile root metadata together only after confirming the selected Node release is supported and security-current, verifying its official archive digest, and repeating clean-install, runtime, quality, build, and regression checks. Keep the certified exact version distinct from the broader compatibility range; do not advance either automatically.

## Windows portable runtime

Install the approved official Node ZIP outside the repository at `%LOCALAPPDATA%\ClinicWise\runtimes\node-v24.23.0-win-x64`. Do not put runtime binaries in Git and do not change machine or user PATH.

In a new `cmd.exe` session, from the project root:

```bat
call scripts\activate-node24.cmd
npm run runtime:verify
```

The batch file validates Node, npm and a child Node before prepending the runtime to the current `cmd.exe` session. Pass a portable root as its first argument when it is stored outside the default location. Use `call scripts\deactivate-node24.cmd` to restore the prior PATH. Closing the shell also discards the change. No execution policy or persistent environment setting is changed.

From a clean checkout: install the exact portable runtime using the approved distribution and verified digest, activate it, then run `npm ci`, `npm run prisma:generate`, and `npm run check:quality`. Do not use `npx` or `npm exec` to locate Node. The repository does not store the runtime, secrets, or machine-specific path.

## Reversal

Use the deactivation script or close the PowerShell session. Remove the portable runtime only through the separately approved local maintenance procedure. Reverting the repository configuration means reverting the G04 commit after reviewing dependent G05/G06 commits; do not delete runtime files or alter global PATH as part of Git rollback.
