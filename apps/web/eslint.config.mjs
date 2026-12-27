import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Clean architecture: dependencies point inward (app -> infrastructure ->
// application -> domain). Each layer lists what it must not import.
const layer = (name, forbidden) => ({
  files: [`src/${name}/**/*.{ts,tsx}`],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            regex: `^(@|\\.\\.)/(${forbidden.join("|")})(/|$)`,
            message: `${name} must not depend on outer layers.`,
          },
        ],
      },
    ],
  },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  layer("domain", ["application", "infrastructure", "app"]),
  layer("application", ["infrastructure", "app"]),
  layer("infrastructure", ["app"]),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
