import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import next from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import react from "@eslint-react/eslint-plugin";
import importX from "eslint-plugin-import-x";
import jsxA11yX from "eslint-plugin-jsx-a11y-x";
import tseslint from "typescript-eslint";
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";

const files = ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"];
const reactRules = {
  "@eslint-react/no-missing-component-display-name": "error",
  "@eslint-react/no-missing-key": "error",
  "@eslint-react/jsx-no-comment-textnodes": "error",
  "@eslint-react/jsx-no-children-prop": "error",
  "@eslint-react/dom-no-dangerously-set-innerhtml-with-children": "error",
  "@eslint-react/no-direct-mutation-state": "error",
  "@eslint-react/dom-no-find-dom-node": "error",
  "@eslint-react/dom-no-render-return-value": "error",
  "@eslint-react/no-component-will-mount": "error",
  "@eslint-react/no-component-will-receive-props": "error",
  "@eslint-react/no-component-will-update": "error",
  "@eslint-react/no-unsafe-component-will-mount": "error",
  "@eslint-react/no-unsafe-component-will-receive-props": "error",
  "@eslint-react/no-unsafe-component-will-update": "error",
};

export default defineConfig([
  {
    name: "clinicwise/typescript-parser",
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: { parser: tseslint.parser },
  },
  reactHooks.configs.flat.recommended,
  next.configs["core-web-vitals"],
  {
    name: "clinicwise/explicit-lint-compatibility",
    files,
    plugins: {
      "@eslint-react": react,
      "import-x": importX,
      "jsx-a11y-x": jsxA11yX,
    },
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: {
      react: { version: "19.3" },
      "import-x/resolver-next": [createTypeScriptImportResolver({ alwaysTryTypes: true })],
    },
    rules: {
      ...reactRules,
      "jsx-a11y-x/alt-text": ["warn", { elements: ["img"], img: ["Image"] }],
      "jsx-a11y-x/aria-props": "warn",
      "jsx-a11y-x/aria-proptypes": "warn",
      "jsx-a11y-x/aria-unsupported-elements": "warn",
      "jsx-a11y-x/role-has-required-aria-props": "warn",
      "jsx-a11y-x/role-supports-aria-props": "warn",
      "import-x/no-anonymous-default-export": "warn",
      "react/no-unknown-property": "off",
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react/jsx-no-target-blank": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
