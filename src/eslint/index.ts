import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

import { getConfigRootDir } from "./config-root.js";
import fsdConfig from "./fsd.js";
import reactConfig from "./react.js";

import type { Linter } from "eslint";

export type { FsdSettings } from "./fsd.js";

function getBaseConfig(): Linter.Config[] {
    const tsconfigRootDir = getConfigRootDir();
    return [
        {
            name: "@fozy-labs/js-configs/ignores",
            ignores: [
                "dist/",
                "coverage/",
                "node_modules/",
                "**/*.test.ts",
                "**/*.test.tsx",
                "src/__tests__/**",
            ],
        },

        js.configs.recommended,

        ...tseslint.configs.strict,

        {
            name: "@fozy-labs/js-configs/parser",
            files: ["**/*.{ts,tsx,cts,mts}"],
            languageOptions: {
                parserOptions: {
                    projectService: true,
                    ...(tsconfigRootDir && { tsconfigRootDir }),
                },
            },
        },

        {
            name: "@fozy-labs/js-configs/rules",
            files: ["src/**/*.ts", "src/**/*.tsx"],
            rules: {
                "@typescript-eslint/no-explicit-any": "off",
                "@typescript-eslint/no-non-null-assertion": "off",
                "@typescript-eslint/no-extraneous-class": "off",
                "@typescript-eslint/no-dynamic-delete": "off",
                "@typescript-eslint/no-invalid-void-type": "off",
                "@typescript-eslint/no-unused-vars": [
                    "error",
                    {
                        argsIgnorePattern: "^_",
                        varsIgnorePattern: "^_",
                        caughtErrorsIgnorePattern: "^_",
                        destructuredArrayIgnorePattern: "^_",
                    },
                ],
            },
        },

        eslintConfigPrettier,
    ];
}

export const configs = {
    get base(): Linter.Config[] {
        return getBaseConfig();
    },
    get react(): Linter.Config[] {
        return reactConfig;
    },
    get fsd(): Linter.Config[] {
        const rootDir = getConfigRootDir();
        return [
            {
                ...fsdConfig,
                ...(rootDir && { settings: { fsd: { rootDir } } }),
            },
        ];
    },
};

export default {
    meta: { name: "@fozy-labs/js-configs" },
    configs,
};
