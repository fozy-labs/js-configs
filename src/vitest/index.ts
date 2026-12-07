import type { ViteUserConfig } from "vitest/config";

export const node = {
    resolve: { tsconfigPaths: true },
    test: {
        globals: true,
        environment: "node",
        coverage: {
            provider: "v8",
            exclude: [
                "src/**/*.test.ts",
                "src/**/*.test.tsx",
                "src/**/index.ts",
                "src/**/*.types.ts",
            ],
            thresholds: {
                statements: 80,
                branches: 80,
                functions: 80,
                lines: 80,
            },
        },
        pool: "forks",
    },
} satisfies ViteUserConfig;

export const dom = {
    ...node,
    test: { ...node.test, environment: "jsdom" },
} satisfies ViteUserConfig;

export default dom;
