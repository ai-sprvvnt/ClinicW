import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyRuntime, EXPECTED_NODE, EXPECTED_NPM } from './verify-runtime.mjs';
import path from 'node:path';

const root = process.env.CW_NODE24_RUNTIME_ROOT || path.dirname(process.execPath);
const nodePath = path.join(root, 'node.exe');
const npmPath = path.join(root, 'npm.cmd');
const good = { nodePath, npmPath, npmResolvedPath: npmPath, childExecPath: nodePath, nodeVersion: EXPECTED_NODE, npmVersion: EXPECTED_NPM };

test('accepts the pinned runtime and its child executable', () => {
  assert.equal(verifyRuntime(good).nodeVersion, EXPECTED_NODE);
});

test('rejects an incorrect Node version', () => {
  assert.throws(() => verifyRuntime({ ...good, nodeVersion: 'v22.21.0' }), /Node incompatible/);
});

test('rejects an incorrect npm version', () => {
  assert.throws(() => verifyRuntime({ ...good, npmVersion: '10.9.4' }), /npm incompatible/);
});

test('rejects npm resolved from another installation', () => {
  assert.throws(() => verifyRuntime({ ...good, npmResolvedPath: path.join(root, 'other', 'npm.cmd') }), /PATH resolves .* instead of the selected runtime npm.cmd/);
});

test('rejects missing runtime paths and a different child executable', () => {
  assert.throws(() => verifyRuntime({ ...good, nodePath: path.join(root, 'missing-node.exe'), npmPath: path.join(root, 'missing-npm.cmd'), childExecPath: path.join(root, 'missing-node.exe') }), /does not exist/);
  assert.throws(() => verifyRuntime({ ...good, childExecPath: path.join(root, 'other-node.exe') }), /child process resolved another node.exe/);
});
