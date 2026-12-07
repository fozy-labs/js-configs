import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";

import type { Linter } from "eslint";

const components = "**/*.{jsx,tsx}";
const config: Linter.Config[] = [
    {
        ...reactHooks.configs.flat.recommended,
        name: "@fozy-labs/js-configs/react-hooks",
        files: [components, "**/src/**/*.{js,cjs,mjs,ts,cts,mts}"],
    },
    {
        ...reactRefresh.configs.vite(),
        name: "@fozy-labs/js-configs/react-refresh",
        files: [components],
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    },
];

export default config;
