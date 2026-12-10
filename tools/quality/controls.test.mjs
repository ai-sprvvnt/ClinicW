import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSource } from './compensatory-checks.mjs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const nodeModules = path.join(root, 'node_modules');

test('five compensatory controls distinguish bad and good examples', () => {
  const bad = analyzeSource([
    'import * as React from "react";',
    'ReactDOM.findDOMNode(node);',
    'class Old extends React.Component { componentWillMount(){} render(){ return this.isMounted() ? <div ref="old">bad > text</div> : null } }',
  ].join('\n'));
  assert.ok(bad.deprecated.length >= 2);
  assert.equal(bad.isMounted.length, 1);
  assert.equal(bad.stringRefs.length, 1);
  assert.equal(bad.unescapedEntities.length, 1);
  assert.equal(bad.classComponents.length, 1);
  const aliasedClass = analyzeSource('import { PureComponent as LegacyBase } from "react"; class Legacy extends LegacyBase { render(){ return <div /> } }');
  assert.equal(aliasedClass.classComponents.length, 1);

  const good = analyzeSource('const Modern = () => <div ref={nodeRef}>a &gt; b</div>;');
  for (const findings of Object.values(good)) assert.equal(findings.length, 0);
});

test('TypeScript compiler detects the two rules classified as redundant', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'clinicwise-quality-ts-'));
  try {
    const cases = [
      ['duplicate.tsx', '<div title="a" title="b" />', 'TS17001'],
      ['undefined.tsx', '<MissingClinicWiseWidget />', 'TS2304'],
      ['good.tsx', 'const ClinicWiseWidget = () => <div title="a" />; <ClinicWiseWidget />', null],
    ];
    for (const [name, source, expected] of cases) {
      const file = path.join(tmp, name);
      await writeFile(file, source, 'utf8');
      const args = [path.join(nodeModules, 'typescript', 'bin', 'tsc'), '--noEmit', '--jsx', 'react-jsx', '--target', 'es2022', '--module', 'esnext', '--moduleResolution', 'bundler', '--strict', '--skipLibCheck', '--types', 'react', '--typeRoots', path.join(nodeModules, '@types'), file];
      const result = spawnSync(process.execPath, args, { encoding: 'utf8', windowsHide: true, cwd: root });
      const output = `${result.stdout}\n${result.stderr}`;
      if (expected) assert.match(output, new RegExp(expected), `${name} was not rejected`);
      else assert.equal(result.status, 0, output);
    }
  } finally { await rm(tmp, { recursive: true, force: true }); }
});
