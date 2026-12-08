import { ESLint } from "eslint";
import { defineConfig } from "eslint/config";

import fozy, { configs } from "../index.js";

describe("ESLint presets", () => {
    it("exposes the base preset without opt-in plugins", () => {
        expect(fozy.configs).toBe(configs);
        const base = configs.base;
        expect(
            base.flatMap((entry) => Object.keys(entry.plugins ?? {})),
        ).toEqual(["@typescript-eslint"]);
    });

    it("omits inferred roots when accessed outside an ESLint config", () => {
        expect(
            configs.base.find(
                ({ name }) => name === "@fozy-labs/js-configs/parser",
            )?.languageOptions?.parserOptions,
        ).toEqual({ projectService: true });
        expect(configs.fsd[0].settings).toBeUndefined();
    });

    it("accepts native extends and later project rules without losing Prettier compatibility", async () => {
        const eslint = new ESLint({
            cwd: import.meta.dirname,
            overrideConfigFile: true,
            overrideConfig: defineConfig(
                { extends: [configs.base, configs.react, configs.fsd] },
                {
                    rules: {
                        "no-console": "error",
                        "react-refresh/only-export-components": "warn",
                    },
                },
            ),
        });
        const config = await eslint.calculateConfigForFile("src/App.tsx");

        expect(config?.rules).toMatchObject({
            "fsd/public-api": [2],
            "no-console": [2, {}],
            "react-refresh/only-export-components": [1, expect.any(Object)],
            semi: [0],
        });
    });

    it("can also be spread into a plain flat config array", async () => {
        const eslint = new ESLint({
            cwd: import.meta.dirname,
            overrideConfigFile: true,
            overrideConfig: [...configs.base, ...configs.react, ...configs.fsd],
        });
        const config = await eslint.calculateConfigForFile("src/App.tsx");

        expect(config?.rules).toMatchObject({
            "fsd/layer-boundaries": [2],
            "react-hooks/rules-of-hooks": [2],
            semi: [0],
        });
    });
});
