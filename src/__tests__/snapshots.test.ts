import { isAbsolute } from "node:path";

import { defineConfig } from "../eslint/index.js";
import prettierConfig from "../prettier/index.js";
import vitestConfig from "../vitest/index.js";
import { editorconfigTemplate } from "../cli/templates/editorconfig.js";
import { gitignoreTemplate } from "../cli/templates/gitignore.js";
import { prettierignoreTemplate } from "../cli/templates/prettierignore.js";

import type { Linter } from "eslint";

describe("Config snapshots", () => {
    // T15: ESLint config snapshot (serializable subset)
    it("eslint config matches snapshot", () => {
        const rootDir = import.meta.dirname;
        const serializable = defineConfig({ rootDir }).map((c) => {
            const parserOptions = c.languageOptions?.parserOptions as
                Linter.ParserOptions | undefined;
            return {
                ...(c.name ? { name: c.name } : {}),
                ...(c.rules ? { rules: c.rules } : {}),
                ...(c.ignores ? { ignores: c.ignores } : {}),
                ...(c.files ? { files: c.files } : {}),
                ...(parserOptions && {
                    parserOptions: {
                        ...parserOptions,
                        tsconfigRootDir:
                            parserOptions.tsconfigRootDir === rootDir
                                ? "<config root>"
                                : parserOptions.tsconfigRootDir,
                    },
                }),
            };
        });
        expect(serializable).toMatchSnapshot();
    });

    // T16: Prettier config snapshot
    it("prettier config matches snapshot", () => {
        expect({
            ...prettierConfig,
            plugins: prettierConfig.plugins.map((plugin) =>
                typeof plugin === "string" && isAbsolute(plugin)
                    ? "<resolved plugin path>"
                    : plugin,
            ),
        }).toMatchSnapshot();
    });

    // T17: Vitest config snapshot
    it("vitest config matches snapshot", () => {
        expect(vitestConfig).toMatchSnapshot();
    });

    // T18: CLI templates snapshot
    it("CLI templates match snapshot", () => {
        expect({
            editorconfig: editorconfigTemplate,
            gitignore: gitignoreTemplate,
            prettierignore: prettierignoreTemplate,
        }).toMatchSnapshot();
    });
});
