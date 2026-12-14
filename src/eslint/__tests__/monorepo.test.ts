import { resolve } from "node:path";

import { ESLint } from "eslint";

import type { Linter } from "eslint";

// FSD and the promise rules show which package config applied.
function relevant(messages: Linter.LintMessage[]) {
    return messages
        .map(({ ruleId }) => ruleId)
        .filter((ruleId) => ruleId?.startsWith("fsd/") || /^ts\/(no-floating-promises|await-thenable)$/.test(ruleId ?? ""));
}

describe("ESLint 10 monorepo config discovery", () => {
    const cwd = resolve(
        import.meta.dirname,
        "../../__tests__/fixtures/monorepo",
    );

    it("uses each package's config directory and merges FSD settings", async () => {
        const eslint = new ESLint({ cwd });
        const paths = [
            "packages/a/src/features/profile/model/probe.ts",
            "packages/b/client/src/features/profile/model/probe.ts",
        ];
        const [a, b] = await eslint.lintFiles(paths);

        expect(a.filePath).toBe(resolve(cwd, paths[0]));
        expect(relevant(a.messages)).toEqual([
            "fsd/public-api",
            "ts/no-floating-promises",
        ]);
        expect(b.filePath).toBe(resolve(cwd, paths[1]));
        expect(relevant(b.messages)).toEqual([
            "fsd/public-api",
            "fsd/public-api",
            "ts/await-thenable",
        ]);
        expect(b.messages.find(({ ruleId }) => ruleId === "fsd/public-api")?.message).toContain(
            'public API at "~/entities/user"',
        );

        for (const [file, project] of [
            [a, "a"],
            [b, "b"],
        ] as const) {
            const config = await eslint.calculateConfigForFile(file.filePath);
            const rootDir = resolve(cwd, "packages", project);
            expect(config?.languageOptions?.parserOptions).toMatchObject({
                projectService: expect.objectContaining({ defaultProject: "tsconfig.json" }),
                tsconfigRootDir: rootDir,
            });
            expect(config?.settings?.fsd).toEqual(
                project === "a"
                    ? { rootDir }
                    : { rootDir, srcDir: "client/src", alias: "~" },
            );
        }
    });
});
