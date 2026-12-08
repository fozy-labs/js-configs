import options from "./config.json";

import type { ImportOrderParserPlugin } from "@ianvs/prettier-plugin-sort-imports";
import type { Config } from "prettier";

// Prettier can load a package-name config through require().
const config: Config & { plugins: string[] } = {
    ...options,
    importOrderParserPlugins:
        options.importOrderParserPlugins as ImportOrderParserPlugin[],
    plugins: options.plugins.map((plugin) => require.resolve(plugin)),
};

export = config;
