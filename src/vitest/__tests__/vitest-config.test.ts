import { defineConfig, mergeConfig } from "vitest/config";

import config, { dom, node } from "../index.js";

describe("Vitest presets", () => {
    it("exports Node and jsdom configs, with jsdom as the default", () => {
        expect(config).toBe(dom);
        expect(node.test.environment).toBe("node");
        expect(dom).toEqual({
            ...node,
            test: { ...node.test, environment: "jsdom" },
        });
        expect(defineConfig(node)).toBe(node);
        expect(defineConfig(dom)).toBe(dom);
    });

    it("leaves setup, test discovery and coverage scope to the consumer", () => {
        expect(node.test).not.toHaveProperty("setupFiles");
        expect(node.test).not.toHaveProperty("include");
        expect(node.test.coverage).not.toHaveProperty("include");
        expect(node.resolve).toEqual({ tsconfigPaths: true });
    });

    it("composes with project test patterns and appends coverage exclusions", () => {
        const test = {
            setupFiles: ["test/setup.ts"],
            include: ["test/**/*.test.ts"],
            coverage: { include: ["src/**"], exclude: ["src/generated/**"] },
        };
        const merged = mergeConfig(node, defineConfig({ test }));

        expect(merged.test).toMatchObject({
            ...test,
            coverage: {
                ...test.coverage,
                exclude: [
                    ...node.test.coverage.exclude,
                    ...test.coverage.exclude,
                ],
            },
        });
        expect(node.test.coverage.exclude).not.toContain("src/generated/**");
        expect(
            mergeConfig(node, { test: { coverage: { exclude: [] } } }).test
                .coverage.exclude,
        ).toEqual(node.test.coverage.exclude);
    });
});
