# @fozy-labs/js-configs

Shared ESLint, Prettier, TypeScript, Vitest, and EditorConfig configurations for fozy-labs packages.

<!-- badges -->

## Quick Start

```bash
npm install -D @fozy-labs/js-configs eslint@^10 prettier@^3 typescript@^6 vitest@^5 vite@^8 @vitest/coverage-v8@^5 jiti
```

The shared ESLint config requires ESLint 10 and Node.js `^22.13.0 || >=24.0.0`. If you use jsdom 31, its Node.js range is `^22.22.2 || ^24.15.0 || >=26.0.0`.

```ts
// eslint.config.ts
import { defineConfig } from "eslint/config";
import fozy from "@fozy-labs/js-configs/eslint";

export default defineConfig({ extends: [fozy.configs.base] });
```

```ts
// prettier.config.ts (Prettier >=3.5, Node.js >=22.18 with type stripping enabled)
import { base } from "@fozy-labs/js-configs/prettier";

export default base;
```

```jsonc
// tsconfig.json
{ "extends": "@fozy-labs/js-configs/typescript", "compilerOptions": { "rootDir": "./src", "outDir": "./dist" }, "include": ["src/**/*"] }
```

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from "vitest/config";
import { node } from "@fozy-labs/js-configs/vitest";
export default mergeConfig(node, defineConfig({ test: { coverage: { include: ["src/**"] } } }));
```

```bash
npx js-configs init          # generates .editorconfig, .gitignore, .prettierignore + npm scripts
```

## ESLint

Use `defineConfig` from `eslint/config` with the presets in `fozy.configs`. For a library, extend `fozy.configs.base`; add `fozy.configs.react`, `fozy.configs.fsd`, or both as needed.

**What's included:**

- Global ignores: `dist/`, `coverage/`, `node_modules/`, `**/*.test.ts`, `**/*.test.tsx`, `src/__tests__/**`
- `@eslint/js` recommended rules
- `typescript-eslint` strict rules
- 6 custom rule overrides (`no-explicit-any` off, `no-non-null-assertion` off, `no-extraneous-class` off, `no-dynamic-delete` off, `no-invalid-void-type` off, `no-unused-vars` with `^_` ignore patterns)
- `projectService: true` for `.ts`, `.tsx`, `.mts`, and `.cts`. ESLint can lint JavaScript and JSX without enabling `allowJs` in `tsconfig.json`.
- `eslint-config-prettier` compatibility layer

`eslint-config-prettier` is last in `base`. The React and FSD presets do not enable conflicting formatting rules. As with other ESLint flat configs, your later config objects can override earlier settings and rules.

### Monorepos and custom config filenames

With ESLint 10, each package can have its own `eslint.config.*`. Run ESLint from the workspace root without configuring paths: ESLint finds each linted file's config, and the presets infer that config file's directory when accessed. They use it for the TypeScript project service and the default FSD source directory (`src/`).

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

```diff
-import sharedConfig from "@fozy-labs/js-configs/eslint";
-export default [...sharedConfig, { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } }];
+import { defineConfig } from "eslint/config";
+import fozy from "@fozy-labs/js-configs/eslint";
+export default defineConfig({ extends: [fozy.configs.base] });
```

### Feature-Sliced Design

```ts
// eslint.config.ts
import { defineConfig } from "eslint/config";
import fozy from "@fozy-labs/js-configs/eslint";

export default defineConfig({ extends: [fozy.configs.base, fozy.configs.fsd] });
```

FSD defaults to `src/` and the `@/` alias. For a different layout, append a flat config object such as `{ settings: { fsd: { srcDir: "app/src", alias: "~" } } }`. The `FsdSettings` type is exported from `@fozy-labs/js-configs/eslint`. ESLint merges these settings with the inferred config directory. An absolute `srcDir` is used directly; a relative path is resolved from the inferred config directory or, if unavailable, ESLint's working directory. Configure the same alias in TypeScript or your bundler.

- `fsd/layer-boundaries`: imports may go down `app` → `pages` → `widgets` → `features` → `entities` → `shared`. Each folder directly under `pages`, `widgets`, `features`, or `entities` is a slice. Imports within a slice are allowed, and `app` and `shared` allow imports between their own segments. Cross-slice imports on the same layer are forbidden, including `@x`.
- `fsd/public-api`: from outside a slice or the Shared layer, use the slice or segment's `index` entry. For example, `@/entities/user` and `../../shared/ui/index` are allowed; `@/entities/user/model/store` is rejected. If `entities/user.ts` sits next to `entities/user/index.ts`, import `@/entities/user/index`: TypeScript resolves the shorter path to the sibling file. The same check applies to public submodule entries in `shared/ui` and `shared/lib`, such as `@/shared/ui/button`.

Both rules check literal specifiers in imports (including TypeScript import forms), re-exports, dynamic `import()`, and CommonJS `require()`. They classify alias and relative paths under `srcDir`; other aliases and computed specifiers are outside their scope. The base config's test ignores still apply. For broader project-structure checks, see [Steiger](https://github.com/feature-sliced/steiger), the standalone FSD linter.

### React

```ts
// eslint.config.ts
import { defineConfig } from "eslint/config";
import fozy from "@fozy-labs/js-configs/eslint";

export default defineConfig({ extends: [fozy.configs.base, fozy.configs.react] });
```

For a React app that uses FSD, use `extends: [fozy.configs.base, fozy.configs.react, fozy.configs.fsd]`.

The React preset applies `react-hooks` 7's flat `recommended` config to JSX/TSX and JS/TS under `src/`. It checks hook order and effect dependencies and includes the recommended React Compiler rules (such as purity, immutability, and refs) without requiring the compiler. `react-refresh/only-export-components` uses the Vite preset for JSX/TSX, allowing compatible constant exports and compound components. Both plugins are installed with the package.

`eslint-plugin-react` and `eslint-plugin-jsx-a11y` are omitted because their current peer ranges do not include ESLint 10.

For TanStack Router file routes handled by its Vite HMR plugin, append a route-specific override:

```ts
import { defineConfig } from "eslint/config";
import fozy from "@fozy-labs/js-configs/eslint";

export default defineConfig({ extends: [fozy.configs.base, fozy.configs.react, fozy.configs.fsd] }, {
  files: ["src/**/*.route.tsx"],
  rules: {
    "react-refresh/only-export-components": [
      "error",
      {
        allowConstantExport: true,
        allowCompoundComponents: true,
        extraHOCs: ["createFileRoute", "createRootRoute"],
      },
    ],
  },
});
```

## Prettier

**What's included:**

- `tabWidth: 4`
- `printWidth: 120`
- Import sorting via `@ianvs/prettier-plugin-sort-imports` with grouped import order (builtins → third-party → `@/` alias → relative)

The shared config resolves the import-sorting plugin to an absolute path from its own dependencies. pnpm consumers do not need a `publicHoistPattern` entry or a direct dependency for this plugin.

### TypeScript config

```ts
// prettier.config.ts
import { base } from "@fozy-labs/js-configs/prettier";

export default base;
```

For `prettier.config.ts`, use Prettier 3.5 or later and Node.js 22.18 or later with type stripping enabled. For older setups supported by the package, use the same code in `prettier.config.mjs`, or in `prettier.config.js` with `"type": "module"`. The package's Prettier peer range remains `^3.0.0`.

### Feature-Sliced Design import order

```ts
// prettier.config.ts
import { fsd } from "@fozy-labs/js-configs/prettier";

export default fsd;
```

FSD changes only `importOrder`: builtins → third-party → FSD aliases → parent-relative → sibling-relative. The `@/` layers are sorted top-down (`app` → `pages` → `widgets` → `features` → `entities` → `shared`) in a single block to keep import lists compact.

### Overrides and extra plugins

```ts
// prettier.config.ts
import type { Config } from "prettier";
import { fsd } from "@fozy-labs/js-configs/prettier";

export default {
  ...fsd,
  printWidth: 100,
  plugins: [...fsd.plugins, "prettier-plugin-tailwindcss"],
} satisfies Config;
```

Both presets are plain objects with typed import-sorting options. To override a property such as `importOrder`, set it after spreading the preset. To add plugins, spread the preset's `plugins` array first to keep its import sorter. Install extra plugins in your project and keep `prettier-plugin-tailwindcss` last, as required by Tailwind. For an older Prettier version, omit `import type` and `satisfies Config` when using this example in JavaScript.

### Zero-config base

For the base config without a config file, add to `package.json`:

```json
{
  "prettier": "@fozy-labs/js-configs/prettier"
}
```

The package-name string and the ESM default import still load the base config. If you used the former `@fozy-labs/js-configs/prettier/fsd` subpath, remove the old `prettier` key or import and use the named `fsd` export in your config file.

## TypeScript

**What's included** (13 `compilerOptions`):

`target: ESNext`, `module: ESNext`, `lib: [DOM, ESNext]`, `strict: true`, `esModuleInterop: true`, `skipLibCheck: true`, `forceConsistentCasingInFileNames: true`, `moduleResolution: bundler`, `resolveJsonModule: true`, `isolatedModules: true`, `noEmitOnError: true`, `declaration: true`, `jsx: react-jsx`

Set `rootDir`, `outDir`, `paths`, `include`, and `exclude` in your project as needed; these settings depend on your project layout (see [What's NOT in the Shared Config](#whats-not-in-the-shared-config)). When migrating to TypeScript 6, remove `baseUrl` and make each `paths` value relative to its tsconfig. Set `rootDir` explicitly to preserve the emitted directory layout and list any ambient types your project uses (for example, `"types": ["node"]`), since TypeScript 6 no longer loads them automatically. TypeScript 7 is not supported by the ESLint parser yet.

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

### tsconfig.test.json

The shared test config adds `types: ["vitest/globals"]` and `noEmit: true`. Use array `extends` (requires TypeScript ≥ 5.0) to chain the local tsconfig with the shared test overlay:

```jsonc
{
  "extends": ["./tsconfig.json", "@fozy-labs/js-configs/typescript/test"],
  "include": ["src/**/*.test.ts", "src/**/*.test.tsx", "src/__tests__/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

The CLI's scaffolded `ts-check` (`tsc --noEmit`) checks `tsconfig.json`. If that config excludes tests, run `tsc -p tsconfig.test.json` separately or use `"test": "tsc -p tsconfig.test.json && vitest run"`. If tests live outside the build's `rootDir`, widen it in the test config. If tests need Node globals on TypeScript 6, set `"types": ["node", "vitest/globals"]` there.

## Vitest

Use **`node`** for libraries and Node.js tests, or **`dom`** for tests that need a DOM. Only `dom` requires `jsdom`. The default import still selects `dom`. The presets require Vitest 5 and use Vite 8's resolver; for alias support in tests, make sure your project resolves Vite ≥ 8.3 (see [TypeScript path aliases](#typescript-path-aliases)).

Both presets enable:

- `globals: true`
- `resolve.tsconfigPaths: true`
- `coverage.provider: "v8"` with 80% thresholds for statements, branches, functions, and lines
- `coverage.exclude`: test files, index files, type files
- `pool: "forks"`

### Composition and migration

For an existing jsdom project, switch to the named `dom` preset and move any setup you still use into the local config:

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from "vitest/config";
import { dom } from "@fozy-labs/js-configs/vitest";

export default mergeConfig(
  dom,
  defineConfig({
    test: {
      setupFiles: ["src/__tests__/setup.ts"], // only if this file exists
      coverage: {
        include: ["src/**"],
      },
    },
  }),
);
```

`mergeConfig` concatenates arrays. The presets leave `test.include` and `setupFiles` unset so Vitest uses its own test discovery and only runs setup files you specify. When migrating, keep any setup you still need as shown above, and set `test.include` explicitly if you relied on the previous `src/**/*.test.ts` and `src/**/*.test.tsx` patterns. `coverage.exclude` remains in the presets so you can append project exclusions without copying the defaults. Choose `coverage.include` for the source you want measured.

### TypeScript path aliases

Define `compilerOptions.paths` in `tsconfig.json`, for example `"paths": { "@/*": ["./src/*"] }`. Vite 8 uses those mappings for test imports and `vi.mock()` without a manual `resolve.alias`, `baseUrl`, or an experimental flag.

Vite applies the mapping only to files that belong to the tsconfig it discovers (the nearest `tsconfig.json` and its project references). The recommended `tsconfig.json` excludes tests, so aliases in tests and setup helpers would not resolve. Point Vite at the existing [`tsconfig.test.json`](#tsconfigtestjson) instead (Vite ≥ 8.3) — the same file is used to type-check tests:

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from "vitest/config";
import { node } from "@fozy-labs/js-configs/vitest";

export default mergeConfig(
  node,
  defineConfig({
    tsconfig: "./tsconfig.test.json",
    test: {
      coverage: {
        include: ["src/**"],
      },
    },
  }),
);
```

Source files imported by the tests resolve their aliases through the same config, so `tsconfig.test.json` can keep including only test files. Do not add `references` from `tsconfig.json` to `tsconfig.test.json` for this: `tsc` then requires `composite` and rejects `noEmit` in the referenced config.

## CLI

```bash
npx js-configs init [--force]
```

Generates dot files from canonical templates and scaffolds npm scripts in `package.json`.

**Files generated:**

| File | Contents |
|------|----------|
| `.editorconfig` | `indent_style: space`, `indent_size: 4`, LF, UTF-8, special rules for `*.md` and `*.{json,yml,yaml}` |
| `.gitignore` | `node_modules`, `.idea`, `dist`, `*.tsbuildinfo`, `*.obsidian`, `coverage` |
| `.prettierignore` | `dist/`, `coverage/`, `node_modules/`, `*.md` |

**Scripts scaffolded:** `build`, `build:watch`, `ts-check`, `test`, `test:watch`, `test:coverage`, `lint`, `lint:fix`, `format`, `format:check`

Use `--force` to overwrite existing files and scripts.

## Override Examples

### Add ESLint rules

Pass extra flat configs after the presets to override rules in ESLint's usual config order.

```ts
import { defineConfig } from "eslint/config";
import fozy from "@fozy-labs/js-configs/eslint";

export default defineConfig({ extends: [fozy.configs.base, fozy.configs.react] }, {
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-console": "error",
    "@typescript-eslint/no-explicit-any": "error",
  },
});
```

### Change Vitest coverage thresholds

```ts
import { defineConfig, mergeConfig } from "vitest/config";
import { node } from "@fozy-labs/js-configs/vitest";

export default mergeConfig(
  node,
  defineConfig({
    test: {
      coverage: {
        include: ["src/lib/**", "src/utils/**"],
        thresholds: {
          branches: 70, // overrides shared 80; other thresholds remain at 80
        },
      },
    },
  }),
);
```

### Add tsconfig paths

```jsonc
{
  "extends": "@fozy-labs/js-configs/typescript",
  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./dist",
    "paths": {
      "@/*": ["./src/*"],
      "@utils/*": ["./src/utils/*"],
      "@components/*": ["./src/components/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts", "**/*.test.tsx", "src/__tests__/**"]
}
```

### Override Prettier option

```ts
import { base } from "@fozy-labs/js-configs/prettier";

export default {
  ...base,
  printWidth: 100,
  singleQuote: true,
};
```

## What's NOT in the Shared Config

The ESLint base preset infers `tsconfigRootDir` from the consumer's config directory. If no standard config is found in the call stack, it leaves inference to typescript-eslint. The settings below still depend on the consuming project and must be configured there as needed.

| Setting | Reason |
|---------|--------|
| `coverage.include` | Entirely project-specific (`src/common/**` vs `src/core/**`) — no shared default is meaningful |
| `paths` / `rootDir` / `outDir` | TypeScript resolves these relative to the tsconfig file — would resolve incorrectly from `node_modules` |
| `include` / `exclude` | TypeScript `extends` **overwrites** (not merges) these arrays — consumer values would silently disappear |

## Consumer-Side Dependencies

These packages must be installed by the consumer — they are not bundled with or transitively provided by `@fozy-labs/js-configs`:

| Package | Purpose |
|---------|---------|
| `@vitest/coverage-v8` | V8 coverage provider (install the same version as Vitest) |
| `jsdom` | Required for the Vitest `dom` preset |
| `jiti` | ESLint's default loader for TypeScript config files; optional when using native TypeScript config loading |

Install alongside:

```bash
npm install -D @vitest/coverage-v8 jiti
npm install -D jsdom # only for the dom preset
```

## Semver Policy

| Change type | Semver bump |
|-------------|-------------|
| Add new lint rule (any severity) | **minor** |
| Change existing rule severity or options | **major** |
| Remove rule | **major** |
| Change Prettier option value | **major** |
| Change tsconfig `compilerOptions` | **major** |
| Bump minimum peerDependency version | **major** |
| Add new config name/metadata | **patch** |
| Fix incorrect rule configuration | **patch** |
| Update CLI templates | **minor** |

## License

MIT
