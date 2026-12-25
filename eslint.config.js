import parser from "@typescript-eslint/parser";
import globals from "globals";
import hooks from "eslint-plugin-react-hooks";

export default [{
  files: ["**/*.{js,jsx}"],
  languageOptions: {
    globals: globals.browser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
  plugins: { "react-hooks": hooks },
  rules: {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "error",
    "no-unused-vars": "error",
    "no-undef": "error",
    "no-dupe-keys": "error",
    "no-unreachable": "error",
  },
}, {
  files: ["src/garden/**/*.{ts,tsx}"],
  languageOptions: { parser },
  plugins: { "react-hooks": hooks },
  rules: {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "error",
  },
}];
