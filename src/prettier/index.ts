import { createRequire } from "node:module";

import options from "./config.json" with { type: "json" };

import type { Config } from "prettier";

const require = createRequire(import.meta.url);
const config: Config & { plugins: string[] } = {
    ...options,
    plugins: options.plugins.map((plugin) => require.resolve(plugin)),
};

export default config;
