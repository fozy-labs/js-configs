import { createRequire } from "node:module";

import options from "./config.json" with { type: "json" };
import fsdImportOrder from "./fsd-order.json" with { type: "json" };

import type {
    ImportOrderParserPlugin,
    PluginConfig,
} from "@ianvs/prettier-plugin-sort-imports";
import type { Config } from "prettier";

export type PrettierConfig = Config & PluginConfig;

export interface PrettierConfigOptions {
    fsd?: boolean;
}

const require = createRequire(import.meta.url);
const baseConfig = {
    ...options,
    importOrderParserPlugins:
        options.importOrderParserPlugins as ImportOrderParserPlugin[],
    plugins: options.plugins.map((plugin) => require.resolve(plugin)),
} satisfies PrettierConfig;
const config: PrettierConfig & { plugins: string[] } = baseConfig;

export default config;

export function defineConfig(
    { fsd }: PrettierConfigOptions = {},
    ...overrides: PrettierConfig[]
): PrettierConfig {
    const plugins: NonNullable<PrettierConfig["plugins"]> = [
        ...baseConfig.plugins,
    ];
    const result: PrettierConfig = {
        ...baseConfig,
        importOrder: [...(fsd ? fsdImportOrder : baseConfig.importOrder)],
        importOrderParserPlugins: [...baseConfig.importOrderParserPlugins],
        plugins,
    };

    for (const { plugins: extraPlugins = [], ...override } of overrides) {
        Object.assign(result, override);
        plugins.push(...extraPlugins);
    }

    return result;
}
