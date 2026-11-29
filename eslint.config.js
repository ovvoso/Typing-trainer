// Configuration ESLint « flat » (ESLint 9), basée sur les configs officielles :
// https://eslint.org/docs/latest/use/configure/configuration-files
// https://typescript-eslint.io/getting-started
// https://react.dev/reference/eslint-plugin-react-hooks
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist", "coverage"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Les nombres dans les template literals sont sûrs et omniprésents (classes, SVG).
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
    },
  },
  {
    // Dette connue : le moteur de frappe lit des refs pendant le rendu et
    // enchaîne des setState dans des effets. Il sera réécrit en module pur
    // (sans React) à l'étape « moteur + performances » du plan ; ce bloc
    // sera alors supprimé. Ne pas ajouter d'autres fichiers ici.
    files: ["src/hooks/useTypingEngine.ts", "src/App.tsx"],
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/exhaustive-deps": "off",
    },
  },
  {
    files: ["*.config.{js,ts}"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["**/*.js"],
    extends: [js.configs.recommended],
  },
  // Doit rester en dernier : désactive les règles de style gérées par Prettier.
  prettier,
]);
