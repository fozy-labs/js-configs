import { defineConfig } from "eslint/config";

import fozy from "../../../../../eslint/index.js";

export default defineConfig(
    { extends: [fozy.configs.base, fozy.configs.fsd] },
    { settings: { fsd: { alias: "~" } } },
    {
        settings: { fsd: { srcDir: "client/src" } },
        rules: {
            "@typescript-eslint/no-floating-promises": "error",
            "@typescript-eslint/await-thenable": "error",
        },
    },
);
