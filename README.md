# @fozy-labs/js-configs

Shared ESLint, Prettier, TypeScript, and Vitest configurations for fozy-labs packages.

## Install

```bash
npm install -D @fozy-labs/js-configs eslint@^10 prettier@^3 typescript@^6 vitest@^5
```

Node.js `^22.13.0 || >=24.0.0` is required. TypeScript 5 is also supported.

## ESLint

```js
// eslint.config.mjs
import { defineConfig } from "eslint/config";
import fozy from "@fozy-labs/js-configs/eslint";

export default defineConfig({ extends: [fozy.configs.base] });
```

`base` uses ESLint's recommended rules, typescript-eslint's strict rules, and `eslint-config-prettier`. The TypeScript project service runs only for TypeScript files. The preset ignores `dist/`, `coverage/`, `node_modules/`, `**/*.test.ts`, `**/*.test.tsx`, and `src/__tests__/**`.

Add `fozy.configs.react`, `fozy.configs.fsd`, or both after `base` in `extends`. Pass additional config objects to `defineConfig` after the presets to override rules. For `eslint.config.ts`, install `jiti` unless you use ESLint's native TypeScript config loading.

### React

`react` enables the recommended React Hooks rules for JSX/TSX and for JS/TS under `src/`. It also enables `react-refresh/only-export-components` with Vite defaults for JSX/TSX. For TanStack Router routes handled by its Vite plugin, add a file-specific rule override with `extraHOCs: ["createFileRoute", "createRootRoute"]`, `allowConstantExport: true`, and `allowCompoundComponents: true`.

### Feature-Sliced Design

`fsd` checks alias and relative imports under `src/`, using `@/` by default:

- `fsd/layer-boundaries` allows imports down the layer order (`app` → `pages` → `widgets` → `features` → `entities` → `shared`) and within a slice. Cross-slice imports on the same layer are forbidden, including `@x`. Segments in `app` and `shared` can import each other within their layer.
- `fsd/public-api` requires imports from outside a slice or the Shared layer to go through the public entry. Use `@/entities/user` instead of `@/entities/user/model/store`. If `entities/user.ts` shadows `entities/user/index.ts`, import `@/entities/user/index` explicitly. The same applies to public submodules in `shared/ui` and `shared/lib`.

Set `settings.fsd` in a later config object to change the defaults, for example `{ settings: { fsd: { srcDir: "app/src", alias: "~" } } }`. Relative `srcDir` paths start at the inferred config directory, falling back to ESLint's working directory. Configure the alias in TypeScript or your bundler too.

### Monorepos and custom config filenames

ESLint 10 finds `eslint.config.*` per linted file, so you can lint from the workspace root with a config in each package. The presets infer that config's directory for the TypeScript project service and FSD. With symlinked configs, the FSD source directory is relative to the package containing the link.

For a custom filename (such as `eslint --config custom.mjs`), set `tsconfigRootDir` and, if using FSD, an absolute `settings.fsd.srcDir` explicitly:

```js
// custom.mjs
import { resolve } from "node:path";
import { defineConfig } from "eslint/config";
import fozy from "@fozy-labs/js-configs/eslint";

export default defineConfig(
  { extends: [fozy.configs.base, fozy.configs.fsd] },
  {
    languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } },
    settings: { fsd: { srcDir: resolve(import.meta.dirname, "src") } },
  },
);
```

### Migrating from 0.1.x

Replace the old ESLint array spread with `extends: [fozy.configs.base]` inside `defineConfig`. Standard `eslint.config.*` files usually no longer need a manual `tsconfigRootDir`. For other changes, see the [changelog](docs/CHANGELOG.md).

## Prettier

For the base preset, add this to `package.json`:

```json
{
  "prettier": "@fozy-labs/js-configs/prettier"
}
```

`base` sets `tabWidth: 4` and `printWidth: 120` and groups imports by Node built-ins, third-party packages, `@/` aliases, and relative paths. The import sorter ships with the preset; pnpm needs no extra hoisting.

For FSD, use the named `fsd` export in a config file instead of the `package.json` key or the old `/prettier/fsd` subpath. It sorts `@/` imports by layer and separates parent-relative from sibling-relative imports.

```js
// prettier.config.mjs
import { fsd } from "@fozy-labs/js-configs/prettier";

export default fsd;
```

Spread `base` or `fsd` to override options, and spread the preset's `plugins` array before appending plugins so the import sorter stays enabled. Keep `prettier-plugin-tailwindcss` last if you use it. A `.ts` config file requires Prettier 3.5+ and Node.js 22.18+ with type stripping enabled.

## TypeScript

The base tsconfig enables strict checking, bundler module resolution, declarations, and `react-jsx`. Set project paths and file globs in your own tsconfig.

### tsconfig.json

```jsonc
{
  "extends": "@fozy-labs/js-configs/typescript",
  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./dist",
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts", "**/*.test.tsx", "src/__tests__/**"]
}
```

With TypeScript 6, remove `baseUrl`, make `paths` targets relative to the tsconfig, and list any ambient types you use (for example, `"types": ["node"]`).

### tsconfig.test.json

Extend the local build config and the test preset to type-check tests with Vitest globals and no output:

```jsonc
{
  "extends": ["./tsconfig.json", "@fozy-labs/js-configs/typescript/test"],
  "include": ["src/**/*.test.ts", "src/**/*.test.tsx", "src/__tests__/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

Run `tsc -p tsconfig.test.json`. Widen `rootDir` in the test config if your tests live outside the build's source directory. If tests also use Node globals, set `"types": ["node", "vitest/globals"]` in the test config.

## Vitest

Use `node` for Node.js tests or `dom` (also the default export) for DOM tests. Install `jsdom` for `dom`; jsdom 31 requires Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`. To collect coverage, install `@vitest/coverage-v8` at the same version as Vitest.

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from "vitest/config";
import { node } from "@fozy-labs/js-configs/vitest";

export default mergeConfig(
  node,
  defineConfig({
    test: {
      coverage: {
        include: ["src/**"],
      },
    },
  }),
);
```

Both presets enable globals and use fork workers. When you run with `--coverage`, V8 measures statements, branches, functions, and lines against 80% thresholds. Set `coverage.include` for the source you want measured. `mergeConfig` appends your exclusions to the preset's exclusions for test, index, and type files. If you relied on the old preset's setup or test discovery, set `test.setupFiles` or `test.include` locally.

### TypeScript path aliases

For aliases in test imports and `vi.mock()`, use Vite 8.3+ with `compilerOptions.paths`. Both presets enable `resolve.tsconfigPaths`. If `tsconfig.json` excludes tests, add `tsconfig: "./tsconfig.test.json"` at the top level of `vitest.config.ts` (next to `test`). Include test setup files that use aliases in that tsconfig too.

## Semver Policy

- **Major:** remove a lint rule, change its severity or options, change Prettier options or TypeScript compiler options, or raise a minimum peer dependency version.
- **Minor:** add a lint rule.
- **Patch:** add a config name or metadata, or fix an incorrect rule configuration.

## License

[MIT](LICENSE)
