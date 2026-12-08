import { resolve } from "node:path";

import { ESLint } from "eslint";
import { defineConfig } from "eslint/config";

import { configs } from "../index.js";

import type { Linter } from "eslint";

const cwd = resolve(
    import.meta.dirname,
    "../../__tests__/fixtures/fsd-project",
);
const eslint = new ESLint({
    cwd,
    overrideConfigFile: true,
    overrideConfig: defineConfig(
        { extends: [configs.base, configs.fsd] },
        { languageOptions: { parserOptions: { tsconfigRootDir: cwd } } },
    ),
});

function violation(rule: string, message: string, line: number) {
    return { ruleId: `fsd/${rule}`, message, line };
}

function deep(line: number, specifier: string, entry = "@/entities/user") {
    return violation(
        "public-api",
        `Import "${specifier}" through the public API at "${entry}".`,
        line,
    );
}

function diagnostics(messages: Linter.LintMessage[]) {
    return messages.map(({ ruleId, message, line }) => ({
        ruleId,
        message,
        line,
    }));
}

describe("FSD ESLint config", () => {
    it("allows imports down to a public API, within a slice, and between App segments", async () => {
        const results = await eslint.lintFiles([
            "src/features/sign-in/ui/allowed.ts",
            "src/app/start.ts",
        ]);

        expect(results).toHaveLength(2);
        expect(results.flatMap(({ messages }) => messages)).toEqual([]);
    });

    it.each(["entities/account", "shared/ui/badge"])(
        "rejects imports shadowed by a file at %s and allows explicit directory entries",
        async (target) => {
            const [result] = await eslint.lintText(
                [
                    `import "@/${target}";`,
                    `import "../../../${target}";`,
                    `import "@/${target}/index";`,
                    `import "../../../${target}/index";`,
                    `import "@/${target}/";`,
                    `import "../../../${target}/";`,
                    `import "@/${target}/.";`,
                    `import "../../../${target}/.";`,
                ].join("\n"),
                { filePath: "src/features/sign-in/ui/allowed.ts" },
            );

            expect(
                result.messages.map(({ ruleId, line }) => ({ ruleId, line })),
            ).toEqual([
                { ruleId: "fsd/public-api", line: 1 },
                { ruleId: "fsd/public-api", line: 2 },
                { ruleId: "fsd/public-api", line: 7 },
            ]);
        },
    );

    it("accepts a Shared submodule whose public API is a declaration file", async () => {
        const [result] = await eslint.lintText(
            [
                'import type { Contract } from "@/shared/lib/contracts";',
                'import type { Contract as Same } from "../../../shared/lib/contracts";',
                'import type { Contract as Index } from "@/shared/lib/contracts/index";',
                "export type { Contract, Same, Index };",
            ].join("\n"),
            { filePath: "src/features/sign-in/ui/allowed.ts" },
        );

        expect(result.messages).toEqual([]);
    });

    it("checks aliased and relative imports, re-exports, and TypeScript module references", async () => {
        const [result] = await eslint.lintFiles(
            "src/features/sign-in/ui/forbidden.ts",
        );
        const crossSlice =
            '"features/sign-in" cannot import another slice on the same layer ("features/settings").';

        expect(diagnostics(result.messages)).toEqual([
            violation("layer-boundaries", crossSlice, 1),
            violation("layer-boundaries", crossSlice, 2),
            violation(
                "layer-boundaries",
                '"features/sign-in" cannot import from the higher layer "app".',
                3,
            ),
            deep(4, "@/entities/user/model/store"),
            deep(5, "../../../entities/user/model/store"),
            deep(6, "@/shared/ui/button/private", "@/shared/ui"),
            deep(7, "@/shared/ui/internal", "@/shared/ui"),
            violation(
                "public-api",
                'Import a public API from "entities" instead of the layer root ("@/entities").',
                8,
            ),
            deep(9, "@/entities/user/model"),
            deep(10, "@/entities/user/model/store?raw"),
            deep(11, "@/entities/user/model/store"),
            deep(12, "../../../entities/user/model/store"),
            deep(13, "@/entities/user/model/store"),
            deep(14, "@/entities/user/model/store"),
            deep(15, "@/entities/user/model/store"),
            {
                ruleId: "@typescript-eslint/no-require-imports",
                message: "A `require()` style import is forbidden.",
                line: 16,
            },
            deep(16, "@/entities/user/model/store"),
        ]);
    });

    it("lets Shared segments import each other and blocks Shared imports to higher layers", async () => {
        const [result] = await eslint.lintFiles("src/shared/ui/internal.ts");

        expect(diagnostics(result.messages)).toEqual([
            violation(
                "layer-boundaries",
                '"shared" cannot import from the higher layer "app".',
                2,
            ),
            violation(
                "layer-boundaries",
                '"shared" cannot import from the higher layer "entities".',
                3,
            ),
        ]);
    });

    it("checks CommonJS requires unless require is locally defined", async () => {
        const lint = new ESLint({
            cwd,
            overrideConfigFile: true,
            overrideConfig: defineConfig(
                { extends: [configs.base, configs.fsd] },
                {
                    languageOptions: {
                        sourceType: "commonjs",
                        parserOptions: { projectService: false },
                    },
                    rules: { "@typescript-eslint/no-require-imports": "off" },
                },
            ),
        });
        const [result] = await lint.lintFiles(
            "src/features/sign-in/require.cjs",
        );

        expect(diagnostics(result.messages)).toEqual([
            deep(1, "@/entities/user/model/store"),
        ]);
    });

    it.each(["fsd-project/src", resolve(cwd, "src")])(
        "supports settings.fsd.srcDir = %s without an inferred root",
        async (srcDir) => {
            const lint = new ESLint({
                cwd: resolve(cwd, ".."),
                overrideConfigFile: true,
                overrideConfig: defineConfig(
                    { extends: [configs.fsd] },
                    { settings: { fsd: { srcDir, alias: "~/src/" } } },
                ),
            });
            const [result] = await lint.lintText(
                'import "~/src/entities/user/model/store";\nimport "@other/package";',
                { filePath: "fsd-project/src/features/sign-in/main.js" },
            );

            expect(diagnostics(result.messages)).toEqual([
                deep(
                    1,
                    "~/src/entities/user/model/store",
                    "~/src/entities/user",
                ),
            ]);
        },
    );

    it("respects the shared test ignores", async () => {
        expect(
            await eslint.isPathIgnored("src/shared/config/internal.test.ts"),
        ).toBe(true);
        expect(await eslint.isPathIgnored("src/__tests__/fixture.ts")).toBe(
            true,
        );
    });
});
