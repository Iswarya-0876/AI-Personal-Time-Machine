import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  globalIgnores([
    // Next.js generated files
    ".next/**",
    "out/**",
    "android/**",
    "frontend/**",
    "backend/**",
    "mobile/**",
    "mobile-app/**",
    "out/**",
    "build/**",
    "next-env.d.ts",

    // Dependencies
    "node_modules/**",

    // Generated and minified files
    "public/**/*.min.js",
    "public/**/*.min.mjs",
    "public/**/*.js",
    "public/**/*.mjs",

    // Other generated files
    "coverage/**",
    "dist/**",
  ]),
]);

export default eslintConfig;
