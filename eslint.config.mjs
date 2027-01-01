// Strict lint rules for every TypeScript package. Each rule maps to a principle in AGENTS.md.
// Tune a threshold here for everyone; an inline disable is for one line, names its rule and
// gives a reason after "--" (see "Linting" in AGENTS.md).
import js from "@eslint/js";
import eslintComments from "@eslint-community/eslint-plugin-eslint-comments";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import { hywayPlugin } from "./tools/lint/plugin.mjs";

const MAX_PARAMETERS = 3;
const MAX_COMPLEXITY = 10;
const MAX_DEPTH = 3;
const MAX_FUNCTION_LINES = 40;
const MAX_FILE_LINES = 300;
const MAX_NESTED_CALLBACKS = 3;
const ALLOWED_NUMBERS = [-1, 0, 1, 2];
const BOOLEAN_PREFIXES = ["is", "has", "can", "should", "was", "will", "did"];

const TYPESCRIPT_FILES = ["**/*.ts"];
const LIBRARY_SOURCE_FILES = ["languages/typescript/src/**/*.ts"];
const LIBRARY_CORE_FILES = ["languages/typescript/src/core/**/*.ts"];
const GAME_LOGIC_FILES = ["games/*/typescript/src/**/*.ts"];
/** A game's whole module as `hyway build` writes it: read and changed by its topics, in games/<game>/hyway. */
const WRITTEN_GAME_FILES = ["games/*/typescript/src/index.ts"];
/** A game's page as `hyway build` writes it from its page.hyway, where the board's measures and drawings are read. */
const WRITTEN_PAGE_FILES = ["games/*/ui/page.ts"];
const TEST_FILES = ["**/tests/**/*.ts"];
/** Constants modules, where every number is named by its key. */
const CONSTANT_FILES = ["**/constants.ts", "**/constants/**/*.ts"];
const INDEX_FILES = ["**/index.ts"];
const RUST_UI_FILES = ["games/*/ui/*/rust.ts", "games/*/ui/rust-engine.ts"];
const RUST_ENGINE_FILES = ["games/*/ui/engine-rust.ts"];
/** Room for every RUST_UI_FILES match: two renderers per game plus a rust-engine.ts in some games. */
const MAX_DEFAULT_PROJECT_FILES = 32;

/** An inline disable names its rules, covers as little as possible and says why. */
const disableCommentRules = {
  "@eslint-community/eslint-comments/require-description": ["error", { ignore: [] }],
  "@eslint-community/eslint-comments/no-unlimited-disable": "error",
  "@eslint-community/eslint-comments/disable-enable-pair": "error",
  "@eslint-community/eslint-comments/no-aggregating-enable": "error",
  "@eslint-community/eslint-comments/no-duplicate-disable": "error",
  "@eslint-community/eslint-comments/no-unused-enable": "error",
};

const cleanCodeRules = {
  "max-params": "off",
  "@typescript-eslint/max-params": ["error", { max: MAX_PARAMETERS }],
  complexity: ["error", MAX_COMPLEXITY],
  "max-depth": ["error", MAX_DEPTH],
  "max-lines-per-function": [
    "error",
    { max: MAX_FUNCTION_LINES, skipBlankLines: true, skipComments: true },
  ],
  "max-lines": ["error", { max: MAX_FILE_LINES, skipBlankLines: true, skipComments: true }],
  "max-nested-callbacks": ["error", MAX_NESTED_CALLBACKS],
  "no-else-return": ["error", { allowElseIf: false }],
  "no-nested-ternary": "error",
  "no-param-reassign": ["error", { props: false }],
  "prefer-const": "error",
  "no-var": "error",
  eqeqeq: ["error", "always"],
  curly: ["error", "multi-line"],
  "no-console": "error",
  "no-warning-comments": ["error", { terms: ["todo", "fixme", "xxx"] }],
  "no-magic-numbers": "off",
  "@typescript-eslint/no-magic-numbers": [
    "error",
    {
      ignore: ALLOWED_NUMBERS,
      ignoreArrayIndexes: true,
      ignoreDefaultValues: true,
      ignoreEnums: true,
      ignoreNumericLiteralTypes: true,
      ignoreReadonlyClassProperties: true,
      ignoreTypeIndexes: true,
    },
  ],
  "hyway/no-boolean-parameters": "error",
};

const typeRules = {
  // Numbers read the same in a template as in String(n); objects, nullish and booleans still need a decision.
  "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
  "@typescript-eslint/explicit-module-boundary-types": "error",
  "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
  "@typescript-eslint/consistent-type-exports": "error",
  "@typescript-eslint/no-import-type-side-effects": "error",
  "@typescript-eslint/switch-exhaustiveness-check": "error",
  "@typescript-eslint/prefer-readonly": "error",
  "@typescript-eslint/strict-boolean-expressions": [
    "error",
    { allowString: false, allowNumber: false, allowNullableObject: true },
  ],
};

/** Naming conventions; `extraOptions` are appended for files that mirror another language's names. */
const getNamingRules = (extraOptions = []) => ({
  "@typescript-eslint/naming-convention": [
    "error",
    {
      selector: "default",
      format: ["camelCase"],
      leadingUnderscore: "forbid",
      trailingUnderscore: "forbid",
    },
    { selector: "import", format: ["camelCase", "PascalCase"] },
    { selector: "typeLike", format: ["PascalCase"] },
    { selector: "enumMember", format: ["PascalCase"] },
    {
      selector: "variable",
      modifiers: ["const", "global"],
      format: ["camelCase", "UPPER_CASE", "PascalCase"],
    },
    { selector: "variable", types: ["boolean"], format: ["PascalCase"], prefix: BOOLEAN_PREFIXES },
    {
      // Quoted keys are outside names: step text ("four chance"), CSS properties, HTTP headers.
      selector: ["objectLiteralProperty", "objectLiteralMethod", "typeProperty"],
      format: null,
      modifiers: ["requiresQuotes"],
    },
    {
      selector: ["typeProperty", "classProperty"],
      format: ["camelCase", "UPPER_CASE"],
    },
    {
      // Object keys may also be outside names in PascalCase, such as KeyboardEvent codes (ArrowUp).
      selector: "objectLiteralProperty",
      format: ["camelCase", "UPPER_CASE", "PascalCase"],
    },
    {
      selector: "parameter",
      modifiers: ["unused"],
      format: ["camelCase"],
      leadingUnderscore: "allow",
    },
    ...extraOptions,
  ],
});

const namingRules = getNamingRules();

const RESTRICTED_SYNTAX = [
  {
    selector: "ExportDefaultDeclaration",
    message: "Use a named export so the import name matches the file name.",
  },
  {
    selector: "TSEnumDeclaration",
    message: "Use a string-literal union; enums emit runtime code and break erasable syntax.",
  },
];

/** tsc copies an import's path into dist as written, and Node and browsers load only a whole path. */
const UNPUBLISHABLE_IMPORTS = [
  {
    selector: "[source.value=/^[.]/]:not([source.value=/[.]js$/])",
    message: "End a relative import with .js; the published package cannot load it otherwise.",
  },
  {
    selector: "[source.value=/^@[^a-z]/]",
    message: "Use a relative import; the @/ alias does not exist in the published package.",
  },
];

const importRules = {
  "no-restricted-syntax": ["error", ...RESTRICTED_SYNTAX],
  "no-duplicate-imports": "off",
  "@typescript-eslint/no-require-imports": "error",
};

/** Layers (AGENTS.md, "Architecture"): pure logic never imports I/O or UI code. */
const pureLogicImportRules = {
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        {
          regex: "(^|/)(web|node)(/|$)",
          message: "Pure logic must not depend on web/ or node/ helpers.",
        },
        { regex: "(^|/)ui(/|$)", message: "Pure logic must not depend on UI code." },
        { regex: "^node:", message: "Pure logic must not do I/O; inject it from the caller." },
        { regex: "^hyway/core/", message: "Import from 'hyway/core', not a deep path." },
      ],
    },
  ],
};

export default defineConfig(
  globalIgnores([
    "**/node_modules/",
    "**/dist/",
    "**/target/",
    "**/ui/wasm/",
    "site/public/",
    "site/assets/",
    "examples/",
    "**/*.d.ts",
  ]),
  {
    files: ["**/*.mjs", "**/*.js"],
    extends: [js.configs.recommended],
    languageOptions: { globals: { console: "readonly", process: "readonly", URL: "readonly" } },
  },
  {
    // Steps that read a page have functions that run inside it.
    files: ["tools/algorithms/steps/**/*.mjs"],
    languageOptions: {
      globals: {
        document: "readonly",
        location: "readonly",
        window: "readonly",
        DOMPoint: "readonly",
        URLSearchParams: "readonly",
      },
    },
  },
  {
    files: TYPESCRIPT_FILES,
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        // The Rust UI entry points import wasm-bindgen output that only exists after a build,
        // so the UI tsconfigs leave them out; lint them in a default project instead.
        projectService: {
          allowDefaultProject: RUST_UI_FILES,
          maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING:
            MAX_DEFAULT_PROJECT_FILES,
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    plugins: { hyway: hywayPlugin, "@eslint-community/eslint-comments": eslintComments },
    rules: {
      ...cleanCodeRules,
      ...typeRules,
      ...namingRules,
      ...importRules,
      ...disableCommentRules,
    },
  },
  {
    files: LIBRARY_SOURCE_FILES,
    ignores: INDEX_FILES,
    rules: { "hyway/one-export-per-file": "error", "hyway/file-name-matches-export": "error" },
  },
  {
    files: LIBRARY_SOURCE_FILES,
    rules: { "no-restricted-syntax": ["error", ...RESTRICTED_SYNTAX, ...UNPUBLISHABLE_IMPORTS] },
  },
  { files: [...LIBRARY_CORE_FILES, ...GAME_LOGIC_FILES], rules: pureLogicImportRules },
  { files: WRITTEN_GAME_FILES, rules: { "max-lines": "off" } },
  {
    files: WRITTEN_PAGE_FILES,
    rules: {
      "@typescript-eslint/no-magic-numbers": "off",
      complexity: "off",
      "max-lines": "off",
      "max-lines-per-function": "off",
    },
  },
  { files: CONSTANT_FILES, rules: { "@typescript-eslint/no-magic-numbers": "off" } },
  {
    // A Rust engine adapter describes the wasm-bindgen class, whose methods keep Rust's snake_case names.
    files: RUST_ENGINE_FILES,
    rules: getNamingRules([{ selector: "typeMethod", format: ["camelCase", "snake_case"] }]),
  },
  {
    // wasm-bindgen output is untracked for some games, so its imports are untyped until built.
    // The adapter's RustGame interface types the game as soon as it crosses into engine-rust.ts.
    files: RUST_UI_FILES,
    rules: {
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
    },
  },
  {
    files: TEST_FILES,
    rules: {
      "@typescript-eslint/no-magic-numbers": "off",
      "max-lines-per-function": "off",
      "max-nested-callbacks": "off",
      // A step definition takes `this` plus one argument per value its step text captures.
      "@typescript-eslint/max-params": "off",
    },
  },
);
