import { createRequire } from "node:module";

import config, { base, fsd } from "../index.js";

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

    it("exports the base config as the default", () => {
        expect(config).toBe(base);
    });

    it("exports an FSD config with the same base options and its own import order", () => {
        expect(fsd).toEqual({
            ...base,
            importOrder: fsd.importOrder,
        });
        expect(fsd.importOrder).not.toEqual(base.importOrder);
    });

    it("allows native overrides and plugin composition with object spread", () => {
        const result = {
            ...fsd,
            printWidth: 100,
            plugins: [...fsd.plugins, "prettier-plugin-tailwindcss"],
        };

        expect(result.plugins).toEqual([
            ...base.plugins,
            "prettier-plugin-tailwindcss",
        ]);
        expect(result.printWidth).toBe(100);
        expect(fsd.plugins).toHaveLength(1);
        expect(fsd.printWidth).toBe(120);
    });
});
