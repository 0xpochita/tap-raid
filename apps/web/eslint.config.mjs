import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const forbidOuterLayers = (name, forbidden) => ({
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
  forbidOuterLayers("domain", ["application", "infrastructure", "app"]),
  forbidOuterLayers("application", ["infrastructure", "app"]),
  forbidOuterLayers("infrastructure", ["app"]),
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
