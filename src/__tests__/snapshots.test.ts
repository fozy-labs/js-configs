import { isAbsolute } from "node:path";

import { configs } from "../eslint/index.js";
import prettierConfig from "../prettier/index.js";
import { node as vitestNode } from "../vitest/index.js";
import { editorconfigTemplate } from "../cli/templates/editorconfig.js";
import { gitignoreTemplate } from "../cli/templates/gitignore.js";
import { prettierignoreTemplate } from "../cli/templates/prettierignore.js";

describe("Config snapshots", () => {
    // T15: ESLint config snapshot (serializable subset)
    it("eslint config matches snapshot", () => {
        const serializable = configs.base.map((c) => ({
            ...(c.name ? { name: c.name } : {}),
            ...(c.rules ? { rules: c.rules } : {}),
            ...(c.ignores ? { ignores: c.ignores } : {}),
            ...(c.files ? { files: c.files } : {}),
            ...(c.languageOptions?.parserOptions
                ? { parserOptions: c.languageOptions.parserOptions }
                : {}),
        }));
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
        expect(vitestNode).toMatchSnapshot();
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
