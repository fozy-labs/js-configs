import { defineConfig } from "eslint/config";

import fozy from "./src/eslint/index.js";

export default defineConfig({ extends: [fozy.configs.base] });
