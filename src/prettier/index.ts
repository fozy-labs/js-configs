import config from "./config.json" with { type: "json" };

import type { Config } from "prettier";

const prettierConfig: Config = config;

export default prettierConfig;
