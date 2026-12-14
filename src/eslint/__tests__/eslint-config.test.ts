import { ESLint } from "eslint";

import fozy, { configs } from "../index.js";

import type { FozyOptions } from "../index.js";

async function rulesFor(file: string, options: FozyOptions = {}, ...userConfigs: Parameters<typeof fozy>[1][]) {
    const eslint = new ESLint({
        cwd: import.meta.dirname,
        overrideConfigFile: true,
        overrideConfig: await fozy(options, ...userConfigs),
    });
    const config = await eslint.calculateConfigForFile(file);
    return config?.rules ?? {};
}

describe("ESLint preset", () => {
    it("exports the factory as the default and building blocks as configs", () => {
        expect(typeof fozy).toBe("function");
        expect(Object.keys(configs)).toEqual(["react", "fsd"]);
    });

    it("omits the inferred root when configs.fsd is accessed outside an ESLint config", () => {
        expect(configs.fsd[0].settings).toBeUndefined();
    });

    it("sets the shared style and keeps project rules after the preset", async () => {
        const rules = await rulesFor("src/App.ts", {}, { rules: { "no-console": "off", "style/max-len": "off" } });

        expect(rules).toMatchObject({
            "style/indent": [2, 4, expect.any(Object)],
            "style/quotes": [2, "double", expect.any(Object)],
            "style/semi": [2, "always"],
            "style/brace-style": [2, "1tbs", { allowSingleLine: false }],
            "curly": [2, "multi-line", "consistent"],
        });
        expect(rules["no-console"]?.[0]).toBe(0);
        expect(rules["style/max-len"]?.[0]).toBe(0);
    });

    it("turns off autofixes that change behavior or delete text", async () => {
        const rules = await rulesFor("src/App.ts");

        expect(rules).toMatchObject({
            "ts/method-signature-style": [0],
            "ts/consistent-type-definitions": [0],
            "no-undef-init": [0],
            "ts/promise-function-async": [0],
            "ts/strict-boolean-expressions": [0],
        });
        // Still reported; only its fix is disabled.
        expect(rules["jsdoc/empty-tags"]).toEqual([1]);
    });

    it("forbids unsafe any for apps and allows it for libraries", async () => {
        expect(await rulesFor("src/App.ts")).toMatchObject({ "ts/no-unsafe-call": [2] });
        expect(await rulesFor("src/App.ts", { type: "lib" })).toMatchObject({ "ts/no-unsafe-call": [0] });
    });

    it("does not require explicit return types, even for libraries", async () => {
        expect((await rulesFor("src/App.ts", { type: "lib" }))["ts/explicit-function-return-type"]).toEqual([0]);
        const enabled = await rulesFor("src/App.ts", { type: "lib" }, {
            files: ["**/*.ts"],
            rules: { "ts/explicit-function-return-type": "error" },
        });
        expect(enabled["ts/explicit-function-return-type"]?.[0]).toBe(2);
    });

    it("adds React and FSD rules only when enabled", async () => {
        const off = await rulesFor("src/App.tsx");
        expect(off["react-hooks/rules-of-hooks"]).toBeUndefined();
        expect(off["fsd/public-api"]).toBeUndefined();

        const on = await rulesFor("src/App.tsx", { react: true, fsd: true });
        expect(on).toMatchObject({
            "react-hooks/rules-of-hooks": [2],
            "react-refresh/only-export-components": [2, expect.any(Object)],
            "fsd/public-api": [2],
        });
    });

    it("can keep TypeScript without type-aware rules", async () => {
        const rules = await rulesFor("src/App.ts", { typescript: { tsconfigPath: undefined } });

        expect(rules["ts/consistent-type-imports"]?.[0]).toBe(2);
        expect(rules["ts/no-floating-promises"]).toBeUndefined();
    });

    it("can turn off stylistic rules and TypeScript", async () => {
        const rules = await rulesFor("src/App.js", { stylistic: false, typescript: false });

        const enabled = Object.keys(rules).filter((rule) => rules[rule]?.[0] !== 0);
        expect(enabled.filter((rule) => rule.startsWith("style/"))).toEqual([]);
        expect(enabled.filter((rule) => rule.startsWith("ts/"))).toEqual([]);
        expect(rules.curly).toEqual([2, "multi-line", "consistent"]);
    });

    it("ignores tests and extends user ignores", async () => {
        const eslint = new ESLint({
            cwd: import.meta.dirname,
            overrideConfigFile: true,
            overrideConfig: await fozy({ ignores: ["generated/**"] }),
        });

        expect(await eslint.isPathIgnored("src/a.test.ts")).toBe(true);
        expect(await eslint.isPathIgnored("src/__tests__/a.ts")).toBe(true);
        expect(await eslint.isPathIgnored("generated/a.ts")).toBe(true);
        expect(await eslint.isPathIgnored("dist/a.js")).toBe(true);
        expect(await eslint.isPathIgnored("src/a.ts")).toBe(false);
    });
});
