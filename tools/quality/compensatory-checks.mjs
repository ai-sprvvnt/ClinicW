import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sourceRoot = path.join(root, 'src');
const deprecatedMembers = new Set([
  'createClass', 'render', 'hydrate', 'unmountComponentAtNode', 'findDOMNode',
  'renderToNodeStream', 'renderToStaticMarkup', 'renderToString',
]);
const legacyLifecycles = new Set(['componentWillMount', 'componentWillReceiveProps', 'componentWillUpdate']);

function visit(node, fn) {
  fn(node);
  ts.forEachChild(node, child => visit(child, fn));
}

export function analyzeSource(text, file = 'fixture.tsx') {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const issues = { deprecated: [], isMounted: [], stringRefs: [], unescapedEntities: [], classComponents: [] };
  const reactNamespaces = new Set(['React']);
  const componentAliases = new Set();
  for (const statement of sf.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) || statement.moduleSpecifier.text !== 'react') continue;
    const bindings = statement.importClause?.namedBindings;
    if (statement.importClause?.name) reactNamespaces.add(statement.importClause.name.text);
    if (!bindings) continue;
    if (ts.isNamespaceImport(bindings)) reactNamespaces.add(bindings.name.text);
    else for (const element of bindings.elements) {
      if (['Component', 'PureComponent'].includes(element.propertyName?.text || element.name.text)) componentAliases.add(element.name.text);
    }
  }
  visit(sf, node => {
    if ((ts.isPropertyAccessExpression(node) || ts.isPropertyAccessChain(node)) && deprecatedMembers.has(node.name.text)) {
      const owner = node.expression.getText(sf);
      if (/^(React|ReactDOM|ReactDOMServer)$/.test(owner)) issues.deprecated.push({ line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, member: `${owner}.${node.name.text}` });
    }
    if ((ts.isMethodDeclaration(node) || ts.isMethodSignature(node)) && node.name && ts.isIdentifier(node.name) && legacyLifecycles.has(node.name.text)) {
      issues.deprecated.push({ line: sf.getLineAndCharacterOfPosition(node.name.getStart(sf)).line + 1, member: node.name.text });
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'isMounted') {
      issues.isMounted.push({ line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1 });
    }
    if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name) && node.name.text === 'ref' && node.initializer && ts.isStringLiteral(node.initializer)) {
      issues.stringRefs.push({ line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1 });
    }
    if (ts.isJsxText(node)) {
      const raw = node.getText(sf).replace(/&(?:gt|lt|quot|apos|#\d+|#x[\da-f]+);/gi, '');
      if (/[>}"']/.test(raw)) issues.unescapedEntities.push({ line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1 });
    }
    if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
      const base = node.heritageClauses?.flatMap(h => h.types).find(t => {
        const expression = t.expression;
        if (ts.isIdentifier(expression) && componentAliases.has(expression.text)) return true;
        return /(?:^|\.)(?:PureComponent|Component)$/.test(expression.getText(sf));
      });
      if (base) {
        const expression = base.expression;
        const importedComponent = ts.isIdentifier(expression) && componentAliases.has(expression.text);
        const namespaceComponent = ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression) && reactNamespaces.has(expression.expression.text);
        if (importedComponent || namespaceComponent) issues.classComponents.push({ line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1 });
      }
    }
  });
  return issues;
}

async function listTsx(dir) {
  const files = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) files.push(...await listTsx(full));
    else if (/\.(tsx|jsx)$/.test(item.name)) files.push(full);
  }
  return files;
}

export async function runControls(projectRoot = root) {
  const files = await listTsx(path.join(projectRoot, 'src'));
  const totals = { deprecated: [], isMounted: [], stringRefs: [], unescapedEntities: [], classComponents: [] };
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const result = analyzeSource(source, file);
    for (const [control, hits] of Object.entries(result)) {
      for (const hit of hits) totals[control].push({ file: path.relative(projectRoot, file).split(path.sep).join('/'), ...hit });
    }
  }
  return {
    schema: 'clinicwise-compensatory-controls-v1',
    projectRoot: path.resolve(projectRoot),
    typescriptVersion: ts.version,
    sourceFiles: files.length,
    controls: Object.fromEntries(Object.entries(totals).map(([id, findings]) => [id, { passed: findings.length === 0, findingCount: findings.length, findings }])),
    passed: Object.values(totals).every(findings => findings.length === 0),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const projectRoot = process.argv[2] ? path.resolve(process.argv[2]) : root;
    const result = await runControls(projectRoot);
    console.log(JSON.stringify(result, null, 2));
    if (!result.passed) process.exitCode = 1;
  } catch (error) {
    console.error(`quality controls failed: ${error.message}`);
    process.exitCode = 2;
  }
}
