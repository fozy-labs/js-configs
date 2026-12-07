import { resolve } from "node:path";

import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

import { getConfigRootDir } from "./config-root.js";
import { createFsdConfig } from "./fsd.js";
import reactConfig from "./react.js";

import type { Linter } from "eslint";
import type { FsdOptions } from "./fsd.js";

export type { FsdOptions } from "./fsd.js";

export interface ESLintConfigOptions {
    react?: boolean;
    fsd?: boolean | FsdOptions;
    /** Overrides the directory inferred from the calling eslint.config.* file. */
    rootDir?: string;
}

export function defineConfig(
    { react, fsd, rootDir }: ESLintConfigOptions = {},
    ...extraConfigs: Linter.Config[]
): Linter.Config[] {
    const configRoot = rootDir ?? getConfigRootDir();
    if (!configRoot) {
        throw new Error(
            "@fozy-labs/js-configs/eslint: Could not find an eslint.config.* file in the call stack. Pass rootDir: import.meta.dirname to defineConfig().",
        );
    }
    const projectRoot = resolve(configRoot);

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
            languageOptions: {
                parserOptions: {
                    projectService: true,
                    tsconfigRootDir: projectRoot,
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

        ...(fsd
            ? [createFsdConfig(projectRoot, fsd === true ? undefined : fsd)]
            : []),
        ...(react ? reactConfig : []),

        ...extraConfigs,
        eslintConfigPrettier,
    ];
}
