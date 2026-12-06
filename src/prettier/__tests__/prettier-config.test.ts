import { createRequire } from "node:module";

import config from "../index.js";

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
});
