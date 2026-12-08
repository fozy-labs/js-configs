import { createRequire } from "node:module";

import options from "./config.json" with { type: "json" };
import fsdImportOrder from "./fsd-order.json" with { type: "json" };

import type {
    ImportOrderParserPlugin,
    PluginConfig,
} from "@ianvs/prettier-plugin-sort-imports";
import type { Config } from "prettier";

export type PrettierConfig = Config & PluginConfig;

const require = createRequire(import.meta.url);
export const base: PrettierConfig & { plugins: string[] } = {
    ...options,
    importOrderParserPlugins:
        options.importOrderParserPlugins as ImportOrderParserPlugin[],
    plugins: options.plugins.map((plugin) => require.resolve(plugin)),
};

export const fsd: typeof base = {
    ...base,
    importOrder: fsdImportOrder,
};

export default base;
