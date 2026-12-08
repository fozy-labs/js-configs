import {
    mkdirSync,
    mkdtempSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { ESLint } from "eslint";

import { configs } from "../index.js";

function write(file: string, contents: string) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, contents);
}

function writeSources(srcDir: string) {
    write(join(srcDir, "entities/user/index.ts"), "export const user = 1;\n");
    write(
        join(srcDir, "entities/user/model/store.ts"),
        "export const store = 1;\n",
    );
    write(
        join(srcDir, "features/profile/probe.ts"),
        'export { store } from "@/entities/user/model/store";\n',
    );
}

// Node loads eslint.config.js/.mjs through its real path, so a config shared via
// symlinks is evaluated in its target directory, and that directory is inferred.
describe("symlinked ESLint configs", () => {
    let root: string;

    beforeAll(() => {
        root = mkdtempSync(join(tmpdir(), "js-configs-symlink-"));
        write(join(root, "shared/eslint.config.mjs"), "export default [];\n");
        for (const name of ["a", "b"]) {
            writeSources(join(root, "packages", name, "src"));
            symlinkSync(
                join(root, "shared/eslint.config.mjs"),
                join(root, "packages", name, "eslint.config.mjs"),
            );
        }
        writeSources(join(root, "packages/custom/client/src"));
        symlinkSync(
            join(root, "shared/eslint.config.mjs"),
            join(root, "packages/custom/eslint.config.mjs"),
        );
        writeSources(join(root, "packages/other/src"));
        write(
            join(root, "packages/other/eslint.config.mjs"),
            "export default [];\n",
        );
    });

    afterAll(() => {
        rmSync(root, { recursive: true, force: true });
    });

    function lint(file: string, fsd: Record<string, string> = {}) {
        const eslint = new ESLint({
            cwd: root,
            overrideConfigFile: true,
            overrideConfig: [
                ...configs.fsd,
                {
                    settings: {
                        fsd: { rootDir: join(root, "shared"), ...fsd },
                    },
                },
            ],
        });
        return eslint.lintFiles(file);
    }

    it.each(["a", "b"])(
        "resolves srcDir from package %s that links the config",
        async (name) => {
            const [result] = await lint(
                `packages/${name}/src/features/profile/probe.ts`,
            );

            expect(result.messages.map(({ ruleId }) => ruleId)).toEqual([
                "fsd/public-api",
            ]);
        },
    );

    it("keeps a relative srcDir relative to the linking package", async () => {
        const [result] = await lint(
            "packages/custom/client/src/features/profile/probe.ts",
            { srcDir: "client/src" },
        );

        expect(result.messages.map(({ ruleId }) => ruleId)).toEqual([
            "fsd/public-api",
        ]);
    });

    it("ignores a nearer config that is not the inferred one", async () => {
        const [result] = await lint(
            "packages/other/src/features/profile/probe.ts",
        );

        expect(result.messages).toEqual([]);
    });
});
