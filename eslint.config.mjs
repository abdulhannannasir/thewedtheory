import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    // react-hooks' React Compiler-oriented rules (refs/immutability/set-state-in-effect)
    // flag patterns that are the normal, required way to drive three.js/@react-three/fiber:
    // mutating `camera`/`gl` in useFrame, and syncing refs for values read inside RAF loops.
    // These components are never compiled by the React Compiler, so disable those rules here.
    files: ["src/components/studio/r3f/**/*.{ts,tsx}"],
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/preserve-manual-memoization": "off",
    },
  },
  {
    // Same React Compiler analysis: this rule reports as a compilation
    // diagnostic rather than an ordinary lint rule, so a `// eslint-disable-next-line`
    // on the offending effect does not suppress it. Both effects below are
    // intentional "sync local UI state to an external selection/visibility
    // signal" resets ported from the Design Studio; disable file-wide here.
    files: [
      "src/components/studio/DesignStudioModal.tsx",
      "src/components/studio/StudioHelpAndTour.tsx",
    ],
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
