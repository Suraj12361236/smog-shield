import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/"] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2023, sourceType: "module", globals: { ...globals.node } },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      // Keep code easy to read: small functions, shallow branching, strict equality.
      eqeqeq: ["error", "always", { null: "ignore" }],
      "prefer-const": "error",
      "no-var": "error",
      "no-shadow": "error",
      complexity: ["error", 12],
      "max-depth": ["error", 4],
      "max-params": ["error", 5],
      "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
    },
  },
  { files: ["public/**/*.js"], languageOptions: { globals: { ...globals.browser } } },
  // Tests describe many cases in one place, so function length is not a useful signal there.
  { files: ["test/**/*.js"], rules: { "max-lines-per-function": "off", complexity: "off" } },
];
