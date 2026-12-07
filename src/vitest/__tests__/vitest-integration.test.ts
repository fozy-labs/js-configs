import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const cwd = resolve(
    import.meta.dirname,
    "../../__tests__/fixtures/vitest-project",
);
const vitest = fileURLToPath(
    new URL("./vitest.mjs", import.meta.resolve("vitest/package.json")),
);

function runVitest(environment: "node" | "jsdom", lowCoverage = false) {
    const reports = mkdtempSync(join(tmpdir(), "js-configs-vitest-"));
    try {
        const result = spawnSync(
            process.execPath,
            [
                vitest,
                "run",
                "--coverage",
                "--coverage.reportsDirectory",
                reports,
            ],
            {
                cwd,
                encoding: "utf-8",
                env: {
                    ...process.env,
                    FIXTURE_ENVIRONMENT: environment,
                    FIXTURE_LOW_COVERAGE: lowCoverage ? "1" : "",
                    NO_COLOR: "1",
                },
                timeout: 20_000,
            },
        );
        if (result.error) throw result.error;
        return { status: result.status, output: result.stdout + result.stderr };
    } finally {
        rmSync(reports, { recursive: true, force: true });
    }
}

describe("Vitest integration", () => {
    it.each(["node", "jsdom"] as const)(
        "resolves aliases and mocks in %s with coverage enabled",
        (environment) => {
            const { status, output } = runVitest(environment);
            expect(status, output).toBe(0);
            expect(output).toContain("2 passed");
        },
        25_000,
    );

    it("enforces the preset's 80% coverage thresholds", () => {
        const { status, output } = runVitest("node", true);
        expect(status, output).toBe(1);
        expect(output).toContain("2 passed");
        expect(output).toContain("does not meet global threshold (80%)");
    }, 25_000);
});
