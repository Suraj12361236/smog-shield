import js from "@eslint/js";
import globals from "globals";
import jsdoc from "eslint-plugin-jsdoc";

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
      "no-console": "error", // use src/logger.js
      "no-shadow": "error",
      complexity: ["error", 12],
      "max-depth": ["error", 4],
      "max-params": ["error", 5],
      "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
    },
  },
  { files: ["public/**/*.js"], languageOptions: { globals: { ...globals.browser } } },
  // Every exported function must say what it does. Tests, scripts and tiny wrappers are exempt.
  {
    files: ["src/**/*.js", "public/js/**/*.js"],
    plugins: { jsdoc },
    rules: {
      "jsdoc/require-jsdoc": [
        "error",
        {
          publicOnly: true,
          require: { FunctionDeclaration: true, ArrowFunctionExpression: true, FunctionExpression: false, ClassDeclaration: true },
          contexts: ["ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression"],
        },
      ],
    },
  },
  // Locale files are data; the small functions inside them only fill in names and numbers.
  { files: ["src/locales/**/*.js"], rules: { "jsdoc/require-jsdoc": "off" } },
  // Command-line scripts and the logger itself are allowed to print.
  { files: ["scripts/**/*.js", "src/logger.js", "test/**/*.js"], rules: { "no-console": "off" } },
  // Tests describe many cases in one place, so function length is not a useful signal there.
  { files: ["test/**/*.js"], rules: { "max-lines-per-function": "off", complexity: "off" } },
];
