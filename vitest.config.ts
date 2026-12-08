import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        globals: true,
        include: ["src/**/*.test.ts"],
        exclude: [...configDefaults.exclude, "src/__tests__/fixtures/**"],
        // ESLint integration tests build TypeScript programs; V8 coverage slows them down further.
        testTimeout: 30_000,
        coverage: {
            provider: "v8",
            include: ["src/eslint/**", "src/prettier/**", "src/vitest/**"],
            // CommonJS entry for Prettier 3.0, not imported by tests; the coverage parser rejects its TypeScript syntax.
            exclude: ["src/prettier/config.cts"],
        },
    },
});
