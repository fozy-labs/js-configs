import { defineConfig } from "../../../../../eslint/index.js";

export default defineConfig({ fsd: true }, {
    rules: {
        "@typescript-eslint/no-floating-promises": "error",
        "@typescript-eslint/await-thenable": "error",
    },
});
