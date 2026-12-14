# @fozy-labs/js-configs

Shared ESLint, TypeScript, and Vitest configurations for fozy-labs packages.

## Install

```bash
npm install -D @fozy-labs/js-configs eslint@^10 typescript@^6 vitest@^5
```

Node.js `^22.13.0 || >=24.0.0` is required. TypeScript 5 is also supported.

## ESLint

The preset builds on [`@antfu/eslint-config`](https://github.com/antfu/eslint-config) and formats code with ESLint Stylistic instead of Prettier.

```js
// eslint.config.mjs
import fozy from "@fozy-labs/js-configs/eslint";

export default fozy();
```

`fozy()` accepts the [antfu options](https://github.com/antfu/eslint-config#customization) plus `fsd` and `react`. Pass flat configs after the options to override rules:

```js
export default fozy(
  { type: "lib", fsd: true, react: true },
  { rules: { "no-console": "off" } },
);
```

Rule names use antfu's prefixes: `ts/*` instead of `@typescript-eslint/*`, `style/*`, `import/*`, `node/*`, and `test/*`. For `eslint.config.ts`, install `jiti` unless you use ESLint's native TypeScript config loading.

### Style

The style uses 4 spaces in code and 2 in JSON, YAML, and TOML, double quotes, semicolons, trailing commas in multi-line literals, and a 120-character line limit. `eslint --fix` applies it.

Line breaks you write are kept, so a method chain or ternary split across lines stays split. ESLint does not wrap long lines: `style/max-len` reports them and you split them by hand. Single-line blocks such as `if (x) { return x; }` are expanded. A brace-less statement on the same line, such as `if (cond) return null;`, is allowed; a brace-less body on the next line gets braces.

Imports are grouped as Node built-ins, packages, `@/` aliases, parent imports, and sibling imports, with type-only imports last. Groups are separated by a blank line.

### Project type and TypeScript

Type-aware rules use the `tsconfig.json` next to the ESLint config. `type` controls how strict they are about `any`:

- `"app"` (default) reports unsafe use of `any` values (`ts/no-unsafe-*`).
- `"lib"` allows `any` in generic internals.

Explicit return types are not required in either mode: the preset turns off `ts/explicit-function-return-type`, which antfu enables for `lib`. To require them on the public API only, enable `ts/explicit-module-boundary-types` in your config.

`ts/strict-boolean-expressions` and `ts/promise-function-async` are off. The preset also turns off rules whose autofix changes behavior or deletes text: `ts/method-signature-style`, `ts/consistent-type-definitions`, `no-undef-init`, and `jsdoc/empty-tags`.

Pass `typescript: false` to lint JavaScript only, or `typescript: { tsconfigPath: undefined }` to keep TypeScript without type-aware rules.

The preset ignores `**/*.test.ts`, `**/*.test.tsx`, and `src/__tests__/**`, as well as antfu's defaults and `.gitignore`. Pass `ignores` to add more.

### React

`react: true` enables the recommended React Hooks rules for JSX/TSX and for JS/TS under `src/`. It also enables `react-refresh/only-export-components` with Vite defaults for JSX/TSX. For TanStack Router routes handled by its Vite plugin, add a file-specific rule override with `extraHOCs: ["createFileRoute", "createRootRoute"]`, `allowConstantExport: true`, and `allowCompoundComponents: true`.

### Feature-Sliced Design

`fsd: true` checks alias and relative imports under `src/`, using `@/` by default:

- `fsd/layer-boundaries` allows imports down the layer order (`app` → `pages` → `widgets` → `features` → `entities` → `shared`) and within a slice. Cross-slice imports on the same layer are forbidden, including `@x`. Segments in `app` and `shared` can import each other within their layer.
- `fsd/public-api` requires imports from outside a slice or the Shared layer to go through the public entry. Use `@/entities/user` instead of `@/entities/user/model/store`. If `entities/user.ts` shadows `entities/user/index.ts`, import `@/entities/user/index` explicitly. The same applies to public submodules in `shared/ui` and `shared/lib`.

With FSD, alias imports are sorted top-down by layer in a single block. To change the defaults, pass settings instead of `true`, for example `fsd: { srcDir: "app/src", alias: "~" }`. Relative `srcDir` paths start at the inferred config directory, falling back to ESLint's working directory. Configure the alias in TypeScript or your bundler too.

`configs.fsd` and `configs.react` are also exported as plain flat configs for setups that do not use `fozy()`.

### Monorepos and custom config filenames

ESLint 10 finds `eslint.config.*` per linted file, so you can lint from the workspace root with a config in each package. The preset infers that config's directory for the TypeScript project service and FSD. With symlinked configs, the FSD source directory is relative to the package containing the link.

For a custom filename (such as `eslint --config custom.mjs`), set `tsconfigRootDir` and, if using FSD, an absolute `srcDir` explicitly:

```js
// custom.mjs
import { resolve } from "node:path";
import fozy from "@fozy-labs/js-configs/eslint";

export default fozy({
  typescript: { parserOptions: { tsconfigRootDir: import.meta.dirname } },
  fsd: { srcDir: resolve(import.meta.dirname, "src") },
});
```

### Migrating from 0.2.x

- Replace `defineConfig({ extends: [fozy.configs.base, ...] })` with `fozy({ fsd, react })`. `configs.base` was removed.
- Rename rules in overrides and `eslint-disable` comments: `@typescript-eslint/*` becomes `ts/*`.
- Remove Prettier: drop the `"prettier"` key from `package.json`, `prettier.config.*`, and the `prettier` dependency. Run `eslint --fix` once to apply the new style.
- Choose `type: "lib"` for libraries.

For other changes, see the [changelog](docs/CHANGELOG.md).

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
