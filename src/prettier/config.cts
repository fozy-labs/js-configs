import options from "./config.json";

import type { Config } from "prettier";

// Prettier can load a package-name config through require().
const config: Config & { plugins: string[] } = {
    ...options,
    plugins: options.plugins.map((plugin) => require.resolve(plugin)),
};

export = config;
