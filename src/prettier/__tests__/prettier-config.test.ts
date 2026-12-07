import { createRequire } from "node:module";

import config, { defineConfig } from "../index.js";

describe("Prettier shared config", () => {
    // T6: Config shape
    it("exports correct config values", () => {
        expect(config.tabWidth).toBe(4);
        expect(config.printWidth).toBe(120);
        expect(config.importOrder).toHaveLength(9);
        expect(config.importOrderParserPlugins).toBeDefined();
        expect(config.importOrderParserPlugins).toContain("typescript");
        expect(config.importOrderParserPlugins).toContain("jsx");
        expect(config.importOrderParserPlugins).toHaveLength(3);
    });

    it("lists the resolved sort-imports plugin entry point", () => {
        const require = createRequire(import.meta.url);
        expect(config.plugins).toEqual([
            require.resolve("@ianvs/prettier-plugin-sort-imports"),
        ]);
    });

    it("returns the base config by default", () => {
        expect(defineConfig()).toEqual(config);
        expect(defineConfig({ fsd: false })).toEqual(config);
    });

    it("inherits all base options except importOrder when FSD is enabled", () => {
        const fsdConfig = defineConfig({ fsd: true });

        expect(fsdConfig).toEqual({
            ...config,
            importOrder: fsdConfig.importOrder,
        });
        expect(fsdConfig.importOrder).not.toEqual(config.importOrder);
    });

    it("appends plugins in order without changing the base or its inputs", () => {
        const extra = { plugins: ["first-plugin"] };
        const result = defineConfig(
            { fsd: true },
            extra,
            { plugins: [] },
            { plugins: ["prettier-plugin-tailwindcss"] },
        );

        expect(result.plugins).toEqual([
            ...config.plugins,
            "first-plugin",
            "prettier-plugin-tailwindcss",
        ]);
        expect(config.plugins).toHaveLength(1);
        expect(extra.plugins).toEqual(["first-plugin"]);
    });

    it("applies scalar overrides in order and replaces importOrder and file overrides", () => {
        const result = defineConfig(
            { fsd: true },
            {
                printWidth: 100,
                singleQuote: true,
                importOrder: ["^@/features"],
                overrides: [{ files: "*.md", options: { tabWidth: 2 } }],
            },
            {
                printWidth: 90,
                importOrder: ["^@/shared"],
                overrides: [{ files: "*.json", options: { tabWidth: 2 } }],
            },
        );

        expect(result).toMatchObject({
            tabWidth: 4,
            printWidth: 90,
            singleQuote: true,
            importOrder: ["^@/shared"],
            overrides: [{ files: "*.json", options: { tabWidth: 2 } }],
        });
    });
});
