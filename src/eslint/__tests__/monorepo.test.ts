import { resolve } from "node:path";

import { ESLint } from "eslint";

describe("ESLint 10 monorepo config discovery", () => {
    const cwd = resolve(
        import.meta.dirname,
        "../../__tests__/fixtures/monorepo",
    );

    it("uses each package's config directory for FSD and TypeScript project service", async () => {
        const eslint = new ESLint({ cwd });
        const paths = [
            "packages/a/src/features/profile/model/probe.ts",
            "packages/b/src/features/profile/model/probe.ts",
        ];
        const [a, b] = await eslint.lintFiles(paths);

        expect(a.filePath).toBe(resolve(cwd, paths[0]));
        expect(a.messages.map(({ ruleId }) => ruleId)).toEqual([
            "fsd/public-api",
            "@typescript-eslint/no-floating-promises",
        ]);
        expect(b.filePath).toBe(resolve(cwd, paths[1]));
        expect(b.messages.map(({ ruleId }) => ruleId)).toEqual([
            "fsd/public-api",
            "@typescript-eslint/await-thenable",
        ]);

        for (const [file, project] of [
            [a, "a"],
            [b, "b"],
        ] as const) {
            const config = await eslint.calculateConfigForFile(file.filePath);
            expect(config?.languageOptions?.parserOptions).toMatchObject({
                projectService: true,
                tsconfigRootDir: resolve(cwd, "packages", project),
            });
        }
    });
});
