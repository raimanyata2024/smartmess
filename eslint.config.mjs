import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import prettier from "eslint-config-prettier";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  { ignores: [".next/**", "node_modules/**", "data/**", "public/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      eqeqeq: ["error", "always"],
      // a failed lookup must be handled, not asserted away
      "@typescript-eslint/no-non-null-assertion": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      // keep functions and files small enough to read in one sitting
      complexity: ["error", 15],
      "max-params": ["error", 5],
      "max-depth": ["error", 4],
      "max-nested-callbacks": ["error", 4],
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 120, skipBlankLines: true, skipComments: true }],
      "no-var": "error",
      "prefer-const": "error",
    },
  },
  // test files group many cases per module; the function limit still applies
  { files: ["tests/**"], rules: { "max-lines": "off", "@typescript-eslint/no-non-null-assertion": "off" } },
  // formatting is Prettier's job (npm run format:check runs in CI)
  prettier,
];

export default config;
