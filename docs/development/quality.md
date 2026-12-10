# ClinicWise static quality checks

Run the normal quality gate from the pinned Node/npm session:

```bat
npm run check:quality
```

The command uses `&&`; a runtime, TypeScript, ESLint, product-control, or self-test failure stops the chain with a non-zero exit. It does not run a build, dynamic audit, database, service, or functional regression. ESLint's six accepted warnings remain visible and are not suppressed by this gate.

## Compensatory checks

`npm run quality:controls` scans every `.tsx` and `.jsx` file under `src` with the installed TypeScript parser. It prints each control's result and findings and exits non-zero if a finding or scan failure occurs. `npm run test:quality` tests positive and negative synthetic samples separately; passing those self-tests does not replace the product scan in `check:quality`.

| Previous React rule | Versioned product check | Scope and limitation |
| --- | --- | --- |
| `react/no-deprecated` | `deprecated` TypeScript AST control | Finds configured legacy React APIs and lifecycle names in source TSX/JSX. The matcher is syntax-based and cannot prove every dynamically aliased API use. |
| `react/no-is-mounted` | `isMounted` AST control | Rejects calls through an `.isMounted` member in scanned source. |
| `react/no-string-refs` | `stringRefs` AST control | Rejects JSX `ref="..."` attributes; callback and object refs remain permitted. |
| `react/no-unescaped-entities` | `unescapedEntities` AST control | Detects unescaped `>`, `}`, single quote, and double quote in JSX text; encoded entities are accepted. |
| `react/require-render-return` | `classComponents` architecture guard | Rejects React class components, including direct and imported aliases. This is intentionally stricter than the old rule because the project has no class components; any future exception requires revisiting the policy rather than suppressing the finding. |
| `react/jsx-no-duplicate-props` | TypeScript project typecheck | TSX compiler diagnostics reject duplicate JSX attributes; a synthetic duplicate-prop example is also checked. |
| `react/jsx-no-undef` | TypeScript project typecheck | Type checking rejects unresolved JSX component names; positive and negative TSX samples are checked. |

The earlier and current rule counts are not a subtraction-based coverage measure: plugins expose overlapping, renamed, new, and removed rules. C3-R3 recorded the seven unmapped rules above. The five scanner controls are run against ClinicWise source; the two compiler checks run over the actual project through `typecheck`. Synthetic controls verify the checks themselves. React 19's automatic JSX transform removes the old `jsx-uses-react`/`jsx-uses-vars` bookkeeping requirement; it does not justify disabling other React rules.

These checks are local and do not contact external services. Keep the ESLint configuration and severities unchanged unless a separately reviewed policy change is approved. A passing static gate is not a build, security audit, production-readiness decision, or substitute for `npm run test:regression`.
