import { isAbsolute } from "node:path";

import plugin from "./fsd-rules.js";

import type { Linter } from "eslint";

export interface FsdOptions {
    /** Source directory, absolute or relative to ESLint's working directory. */
    srcDir?: string;
    /** Alias pointing to srcDir, without a wildcard. */
    alias?: string;
}

export default function fsd({
    srcDir = "src",
    alias = "@",
}: FsdOptions = {}): Linter.Config[] {
    const options = { srcDir, alias: alias.replace(/\/+$/, "") };
    return [
        {
            name: "@fozy-labs/js-configs/fsd",
            ...(isAbsolute(srcDir) ? { basePath: srcDir } : {}),
            files: ["**/*.{js,jsx,cjs,mjs,ts,tsx,cts,mts}"],
            languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
            plugins: { fsd: plugin },
            rules: {
                "fsd/layer-boundaries": ["error", options],
                "fsd/public-api": ["error", options],
            },
        },
    ];
}
