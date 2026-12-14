import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { ESLint } from "eslint";

import fozy from "../eslint/index.js";

import type { FozyOptions } from "../eslint/index.js";

const FIXTURES = resolve(process.cwd(), "src/__tests__/fixtures");
const eslintFixture = resolve(FIXTURES, "eslint-project");

async function createESLint(options: FozyOptions = {}, fix = false) {
  return new ESLint({
    cwd: eslintFixture,
    fix,
    overrideConfigFile: true,
    overrideConfig: await fozy({
      ...options,
      typescript: { parserOptions: { tsconfigRootDir: eslintFixture } },
    }),
  });
}

async function fix(code: string, options: FozyOptions = {}, filePath = "valid.ts") {
  const eslint = await createESLint(options, true);
  const [result] = await eslint.lintText(code, { filePath });
  return {
    output: result.output ?? code,
    remaining: result.messages.map(({ ruleId }) => ruleId),
  };
}

describe("ESLint integration", () => {
  it("lints valid.ts without errors", async () => {
    const eslint = await createESLint();
    const results = await eslint.lintFiles("valid.ts");
    expect(results.flatMap((r) => r.messages)).toEqual([]);
  });

  it("reports unused variables in violation.ts", async () => {
    const eslint = await createESLint();
    const [result] = await eslint.lintFiles("violation.ts");
    expect(result.messages.map(({ ruleId }) => ruleId)).toContain("unused-imports/no-unused-vars");
  });

  it("runs type-aware rules", async () => {
    const { remaining } = await fix("export async function f() {\n  Promise.resolve(1);\n}\n");
    expect(remaining).toContain("ts/no-floating-promises");
  });

  it("forbids unsafe any in apps and allows it in libraries", async () => {
    const code = "export function f(value: any): number {\n  return value.size;\n}\n";
    expect((await fix(code)).remaining.sort()).toEqual(["ts/no-unsafe-member-access", "ts/no-unsafe-return"]);
    expect((await fix(code, { type: "lib" })).remaining).toEqual([]);
  });
});

describe("ESLint formatting", () => {
  it("formats with double quotes, semicolons and spacing", async () => {
    const { output } = await fix("const x={a:'b',\n c:[1,\n2]}\nexport {x}\n");
    expect(output).toBe("const x = { a: \"b\", c: [1, 2] };\nexport { x };\n");
  });

  it("indents code, JSON and YAML with 2 spaces", async () => {
    expect((await fix("export function f() {\n    return 1;\n}\n")).output).toBe(
      "export function f() {\n  return 1;\n}\n",
    );
    expect((await fix("{\n    \"a\": {\n        \"b\": 1\n    }\n}\n", {}, "data.json")).output).toBe(
      "{\n  \"a\": {\n    \"b\": 1\n  }\n}\n",
    );
    expect((await fix("a:\n    b: 1\n", {}, "data.yaml")).output).toBe("a:\n  b: 1\n");
  });

  it("keeps JSON and YAML at 2 spaces when code uses another indent", async () => {
    const options = { stylistic: { indent: 4 } } as const;
    expect((await fix("export function f() {\n  return 1;\n}\n", options)).output).toBe(
      "export function f() {\n    return 1;\n}\n",
    );
    expect((await fix("{\n    \"a\": 1\n}\n", options, "data.json")).output).toBe("{\n  \"a\": 1\n}\n");
  });

  it("keeps single quotes that avoid escaping", async () => {
    const code = "export const message = 'Import \"a\" through \"b\".';\n";
    expect((await fix(code)).output).toBe(code);
  });

  it("keeps line breaks in member chains and ternaries", async () => {
    const code = [
      "export function run(s: any, status: string) {",
      "  const result = s",
      "    .open()",
      "    .edit()",
      "    .commit();",
      "  const action = status === \"invalidating\"",
      "    ? \"invalidate-error\"",
      "    : \"error\";",
      "  return [result, action];",
      "}",
      "",
    ].join("\n");
    expect((await fix(code, { type: "lib" })).output).toBe(code);
  });

  describe("ternaries with object branches", () => {
    const sameLine = [
      "export function f(ok: boolean) {",
      "  const state = ok",
      "    ? {",
      "      payload: 1,",
      "    } : {",
      "      payload: 2,",
      "    };",
      "  return state;",
      "}",
      "",
    ].join("\n");
    const separateLines = sameLine.replace("    } : {", "    }\n    : {");

    it.each([
      ["`} : {` on one line", sameLine],
      ["`}` and `: {` on separate lines", separateLines],
    ])("keeps %s", async (_, code) => {
      const { output, remaining } = await fix(code);
      expect(output).toBe(code);
      expect(remaining).toEqual([]);
    });

    it("indents branch contents one level past `?`, not two", async () => {
      // antfu's default: contents two levels past `?`, closing brace one level.
      const offset = separateLines
        .replace("      payload: 1,", "        payload: 1,")
        .replace("      payload: 2,", "        payload: 2,")
        .replaceAll("    }\n", "      }\n")
        .replace("    };", "      };");
      expect((await fix(offset)).output).toBe(separateLines);
    });
  });

  it("expands single-line blocks and allows brace-less one-line statements", async () => {
    const { output, remaining } = await fix(
      "export function f(x: number) {\n  if (x > 1) { return x; }\n  if (x < 0) return null;\n  if (x === 0)\n    return 0;\n  return -1;\n}\n",
    );
    expect(output).toBe(
      "export function f(x: number) {\n  if (x > 1) {\n    return x;\n  }\n  if (x < 0) return null;\n  if (x === 0) {\n    return 0;\n  }\n  return -1;\n}\n",
    );
    expect(remaining).toEqual([]);
  });

  it("reports but does not wrap lines over 120 characters", async () => {
    const code = `export const value = [${Array.from({ length: 30 }, (_, i) => i + 100).join(", ")}];\n`;
    const { output, remaining } = await fix(code);
    expect(output).toBe(code);
    expect(remaining).toEqual(["style/max-len"]);
  });

  it("sorts imports by group with type imports last", async () => {
    const { output } = await fix(
      [
        "import type { Linter } from \"eslint\";",
        "import local from \".\";",
        "import sibling from \"./local\";",
        "import parent from \"..\";",
        "import shared from \"@/shared/ui\";",
        "import react from \"react\";",
        "import nested from \"../lib\";",
        "import fs from \"node:fs\";",
        "",
        "export type { Linter };",
        "export { fs, local, nested, parent, react, shared, sibling };",
        "",
      ].join("\n"),
    );
    expect(output).toBe(`import fs from "node:fs";

import react from "react";

import shared from "@/shared/ui";

import parent from "..";
import nested from "../lib";

import local from ".";
import sibling from "./local";

import type { Linter } from "eslint";

export type { Linter };
export { fs, local, nested, parent, react, shared, sibling };
`);
  });

  it("sorts FSD alias imports top-down in a single block", async () => {
    const { output } = await fix(
      [
        "import sibling from \"./local\";",
        "import shared from \"@/shared/ui\";",
        "import react from \"react\";",
        "import user from \"@/entities/user\";",
        "import lib from \"@/lib\";",
        "import page from \"@/pages/home\";",
        "import feature from \"@/features/auth\";",
        "import app from \"@/app\";",
        "import widget from \"@/widgets/header\";",
        "import subApp from \"@/app/providers\";",
        "",
        "export { app, feature, lib, page, react, shared, sibling, subApp, user, widget };",
        "",
      ].join("\n"),
      { fsd: true },
    );
    expect(output.slice(0, output.indexOf("\nexport"))).toBe(`import react from "react";

import app from "@/app";
import subApp from "@/app/providers";
import page from "@/pages/home";
import widget from "@/widgets/header";
import feature from "@/features/auth";
import user from "@/entities/user";
import shared from "@/shared/ui";
import lib from "@/lib";

import sibling from "./local";
`);
  });

  it("does not apply autofixes that change behavior or delete text", async () => {
    const code = [
      "/**",
      " * @internal Keeps this description.",
      " */",
      "export interface Plugin {",
      "  augment(value: string): void;",
      "}",
      "",
      "export type Shape = { value: string };",
      "",
      "export function f() {",
      "  let result: number | undefined = undefined;",
      "  result = 1;",
      "  return result;",
      "}",
      "",
    ].join("\n");
    expect((await fix(code)).output).toBe(code);
  });

  it("reports text after modifier tags without removing it", async () => {
    const code = "/**\n * @internal Keeps this description.\n */\nexport const value = 1;\n";
    const { output, remaining } = await fix(code);
    expect(output).toBe(code);
    expect(remaining).toEqual(["jsdoc/empty-tags"]);
  });
});

describe("TypeScript integration", () => {
  const tsFixture = resolve(FIXTURES, "ts-project");
  const tsc = fileURLToPath(import.meta.resolve("typescript/bin/tsc"));

  function runTsc(...args: string[]) {
    return spawnSync(process.execPath, [tsc, "--noEmit", ...args], {
      encoding: "utf-8",
    });
  }

  // T24: Valid project compiles
  it("compiles valid project with shared tsconfig", () => {
    const result = runTsc("-p", resolve(tsFixture, "tsconfig.json"));
    expect(result.status, result.stdout || result.stderr).toBe(0);
  });

  // T25: Strict mode catches violations
  it("strict mode catches implicit any", () => {
    const result = runTsc("--ignoreConfig", "--strict", resolve(tsFixture, "src/strict-violation.ts"));
    expect(result.status).not.toBe(0);
    expect(result.stdout).toContain("error TS7006");
  });

  // T26: Test tsconfig with vitest globals compiles
  it("test tsconfig recognizes vitest globals", () => {
    const result = runTsc("-p", resolve(tsFixture, "tsconfig.test.json"));
    expect(result.status, result.stdout || result.stderr).toBe(0);
  });
});
