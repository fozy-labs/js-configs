import { defineConfig, mergeConfig } from "vitest/config";

import { dom, node } from "../../../vitest/index.js";

export default mergeConfig(
    process.env.FIXTURE_ENVIRONMENT === "jsdom" ? dom : node,
    defineConfig({
        test: {
            coverage: {
                include: ["src/**"],
                exclude: process.env.FIXTURE_LOW_COVERAGE ? [] : ["src/untested.ts"],
                reporter: ["text"],
            },
        },
    }),
);
