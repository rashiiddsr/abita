import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

// Lint for admin/ & staff/: TypeScript + React Hooks rules (including the ban on setState inside an effect).
export default tseslint.config(
  { ignores: ["dist/**", "**/routeTree.gen.ts"] },
  {
    files: ["admin/src/**/*.{ts,tsx}", "staff/src/**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-empty": ["error", { allowEmptyCatch: true }], // try { localStorage... } catch {}
    },
  },
  {
    // Old findings in the staff app (never linted before): form reset when a sheet opens & refs in the camera hook.
    // Warnings only until cleaned up; camera behavior must be tested on a phone before changing it.
    files: ["staff/src/components/forms.tsx", "staff/src/lib/face/useVerifier.ts"],
    rules: { "react-hooks/set-state-in-effect": "warn", "react-hooks/refs": "warn" },
  },
);
