import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const EXPECTED_NODE = 'v24.23.0';
export const EXPECTED_NPM = '11.21.3';

export function verifyRuntime({ nodePath, npmPath, npmResolvedPath, nodeVersion, npmVersion, childExecPath }) {
  const expectedRoot = path.resolve(process.env.CW_NODE24_RUNTIME_ROOT || path.dirname(nodePath));
  const actualRoot = path.resolve(path.dirname(nodePath));
  if (!existsSync(nodePath) || !existsSync(npmPath)) throw new Error('node.exe or npm.cmd does not exist at the selected runtime path');
  if (actualRoot.toLowerCase() !== expectedRoot.toLowerCase()) throw new Error('node.exe is outside CW_NODE24_RUNTIME_ROOT');
  if (nodeVersion !== EXPECTED_NODE) throw new Error(`Node incompatible: ${nodeVersion}; expected ${EXPECTED_NODE}`);
  if (npmVersion !== EXPECTED_NPM) throw new Error(`npm incompatible: ${npmVersion}; expected ${EXPECTED_NPM}`);
  if (!npmResolvedPath || path.resolve(npmResolvedPath).toLowerCase() !== path.resolve(npmPath).toLowerCase()) throw new Error(`PATH resolves ${npmResolvedPath || 'no npm.cmd'} instead of the selected runtime npm.cmd`);
  if (path.resolve(childExecPath).toLowerCase() !== path.resolve(nodePath).toLowerCase()) throw new Error('child process resolved another node.exe');
  return { nodePath: path.resolve(nodePath), npmPath: path.resolve(npmPath), npmResolvedPath: path.resolve(npmResolvedPath), nodeVersion, npmVersion, childExecPath: path.resolve(childExecPath) };
}

function run(executable, args) {
  return execFileSync(executable, args, { encoding: 'utf8', windowsHide: true, env: process.env }).trim();
}

function resolveNpmCmdFromPath() {
  const candidates = [
    path.join(process.cwd(), 'npm.cmd'),
    ...(process.env.PATH || '').split(path.delimiter).filter(Boolean).map(dir => path.join(dir, 'npm.cmd')),
  ];
  return candidates.find(existsSync) || '';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const nodePath = process.execPath;
    const runtimeRoot = process.env.CW_NODE24_RUNTIME_ROOT || path.dirname(nodePath);
    const npmPath = path.join(runtimeRoot, process.platform === 'win32' ? 'npm.cmd' : 'bin/npm');
    const npmCli = path.join(runtimeRoot, 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (!existsSync(nodePath) || !existsSync(npmPath) || !existsSync(npmCli)) throw new Error('Could not identify the effective Node/npm executables');
    const child = JSON.parse(run(nodePath, ['-e', 'process.stdout.write(JSON.stringify({execPath:process.execPath,version:process.version}))']));
    const npmVersion = run(nodePath, [npmCli, '--version']);
    const npmResolvedPath = resolveNpmCmdFromPath();
    const result = verifyRuntime({ nodePath, npmPath, npmResolvedPath, nodeVersion: process.version, npmVersion, childExecPath: child.execPath });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`runtime verification failed: ${error.message}`);
    process.exitCode = 1;
  }
}
