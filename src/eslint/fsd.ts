import { resolve } from "node:path";

import plugin from "./fsd-rules.js";

import type { Linter } from "eslint";

export interface FsdOptions {
    /** Source directory, absolute or relative to the project root. Defaults to "src". */
    srcDir?: string;
    /** Alias pointing to srcDir, without a wildcard. */
    alias?: string;
}

export function createFsdConfig(
    rootDir: string,
    { srcDir = "src", alias = "@" }: FsdOptions = {},
): Linter.Config {
    const sourceRoot = resolve(rootDir, srcDir);
    const options = { srcDir: sourceRoot, alias: alias.replace(/\/+$/, "") };
    return {
        name: "@fozy-labs/js-configs/fsd",
        basePath: sourceRoot,
        files: ["**/*.{js,jsx,cjs,mjs,ts,tsx,cts,mts}"],
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { fsd: plugin },
        rules: {
            "fsd/layer-boundaries": ["error", options],
            "fsd/public-api": ["error", options],
        },
    };
}
