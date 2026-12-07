import plugin from "./fsd-rules.js";

import type { Linter } from "eslint";

export interface FsdSettings {
    /** Source directory, absolute or relative to the config directory (or ESLint cwd). Defaults to "src". */
    srcDir?: string;
    /** Alias pointing to srcDir, without a wildcard. Defaults to "@". */
    alias?: string;
}

const config: Linter.Config = {
    name: "@fozy-labs/js-configs/fsd",
    files: ["**/*.{js,jsx,cjs,mjs,ts,tsx,cts,mts}"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { fsd: plugin },
    rules: {
        "fsd/layer-boundaries": "error",
        "fsd/public-api": "error",
    },
};

export default config;
