import { resolve } from "node:path";

import { ESLint } from "eslint";
import fozy from "../index.js";

import type { Linter } from "eslint";

const cwd = resolve(
    import.meta.dirname,
    "../../__tests__/fixtures/fsd-project",
);
// Only React diagnostics are asserted here; the rest of the preset also runs.
function reactOnly(messages: Linter.LintMessage[]) {
    return messages.filter(({ ruleId }) => ruleId?.startsWith("react-"));
}

const eslint = new ESLint({
    cwd,
    overrideConfigFile: true,
    overrideConfig: await fozy({ react: true, fsd: true, typescript: { parserOptions: { tsconfigRootDir: cwd } } }),
});

describe("React ESLint config", () => {
    it("reports conditional hooks, missing dependencies and incompatible Fast Refresh exports", async () => {
        const [result] = await eslint.lintFiles(
            "src/shared/ui/BadComponent.tsx",
        );

        expect(
            reactOnly(result.messages).map(({ ruleId, message, severity }) => ({
                ruleId,
                message,
                severity,
            })),
        ).toEqual([
            {
                ruleId: "react-hooks/exhaustive-deps",
                message:
                    "React Hook useEffect has a missing dependency: 'name'. Either include it or remove the dependency array.",
                severity: 1,
            },
            {
                ruleId: "react-hooks/rules-of-hooks",
                message:
                    'React Hook "useState" is called conditionally. React Hooks must be called in the exact same order in every component render.',
                severity: 2,
            },
            {
                ruleId: "react-refresh/only-export-components",
                message:
                    "Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.",
                severity: 2,
            },
        ]);
    });

    it("allows Vite-compatible constant exports", async () => {
        const [result] = await eslint.lintFiles(
            "src/shared/ui/GoodComponent.tsx",
        );

        expect(reactOnly(result.messages)).toEqual([]);
    });

    it.each([
        { extension: "js", returnValue: "null" },
        { extension: "jsx", returnValue: "<div />" },
    ])(
        "reports conditional hooks in .$extension without allowJs",
        async ({ extension, returnValue }) => {
            const lint = new ESLint({
                cwd,
                overrideConfigFile: true,
                overrideConfig: await fozy({
                    react: true,
                    typescript: { parserOptions: { tsconfigRootDir: cwd } },
                }),
            });
            const [result] = await lint.lintText(
                `import { useState } from "react";

                export default function Toggle({ enabled }) {
                    if (enabled) {
                        useState(false);
                    }

                    return ${returnValue};
                }`,
                { filePath: `src/shared/ui/Toggle.${extension}` },
            );

            expect(
                reactOnly(result.messages).map(({ ruleId, message, severity }) => ({
                    ruleId,
                    message,
                    severity,
                })),
            ).toEqual([
                {
                    ruleId: "react-hooks/rules-of-hooks",
                    message: expect.stringContaining(
                        '"useState" is called conditionally',
                    ),
                    severity: 2,
                },
            ]);
        },
    );

    it("checks custom hooks in .ts and scopes Fast Refresh to JSX and TSX", async () => {
        const file = "src/shared/ui/useToggle.ts";
        const [result] = await eslint.lintFiles(file);
        const config = await eslint.calculateConfigForFile(file);

        expect(reactOnly(result.messages).map(({ ruleId }) => ruleId)).toEqual([
            "react-hooks/rules-of-hooks",
        ]);
        expect(config?.rules?.["react-hooks/purity"]).toEqual([2]);
        expect(config?.rules?.["react-hooks/void-use-memo"]).toBeUndefined();
        expect(
            config?.rules?.["react-refresh/only-export-components"],
        ).toBeUndefined();
    });
});
