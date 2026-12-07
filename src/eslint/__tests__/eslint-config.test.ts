import { resolve } from "node:path";

import { ESLint } from "eslint";

import { defineConfig } from "../index.js";

const rootDir = import.meta.dirname;

describe("ESLint defineConfig", () => {
    it("returns a flat config with the base rules and opt-in presets disabled", () => {
        const config = defineConfig({ rootDir });

        expect(config.map(({ name }) => name)).toEqual(
            expect.arrayContaining([
                "@fozy-labs/js-configs/ignores",
                "@fozy-labs/js-configs/parser",
                "@fozy-labs/js-configs/rules",
            ]),
        );
        expect(
            config.flatMap((entry) => Object.keys(entry.plugins ?? {})),
        ).toEqual(["@typescript-eslint"]);
        expect(config.at(-1)?.rules?.semi).toBe("off");
    });

    it("uses an explicit project root for the parser and the FSD source directory", () => {
        const config = defineConfig({ rootDir, fsd: true });

        expect(
            config.find(({ name }) => name === "@fozy-labs/js-configs/parser")
                ?.languageOptions?.parserOptions,
        ).toEqual({ projectService: true, tsconfigRootDir: rootDir });
        expect(
            config.find(({ name }) => name === "@fozy-labs/js-configs/fsd")
                ?.basePath,
        ).toBe(resolve(rootDir, "src"));
    });

    it("gives a clear error if called outside an ESLint config without rootDir", () => {
        expect(() => defineConfig()).toThrow(
            "Could not find an eslint.config.* file in the call stack. Pass rootDir: import.meta.dirname to defineConfig().",
        );
    });

    it("applies extra configs in order after the presets and keeps Prettier compatibility", async () => {
        const eslint = new ESLint({
            cwd: rootDir,
            overrideConfigFile: true,
            overrideConfig: defineConfig(
                { rootDir, react: true },
                { rules: { "no-console": "warn" } },
                {
                    rules: {
                        "no-console": "error",
                        "react-refresh/only-export-components": "warn",
                        semi: "error",
                    },
                },
            ),
        });
        const config = await eslint.calculateConfigForFile("src/App.tsx");

        expect(config?.rules).toMatchObject({
            "no-console": [2, {}],
            "react-refresh/only-export-components": [1, expect.any(Object)],
            semi: [0],
        });
    });
});
