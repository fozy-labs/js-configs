# @fozy-labs/js-configs

Shared ESLint, Prettier, TypeScript, Vitest, and EditorConfig configurations for fozy-labs packages.

<!-- badges -->

## Quick Start

```bash
npm install -D @fozy-labs/js-configs eslint@^10 prettier@^3 typescript@^6 vitest@^5 @vitest/coverage-v8@^5 jsdom jiti
```

The shared ESLint config requires ESLint 10 and Node.js `^22.13.0 || >=24.0.0`. If you use jsdom 31, its Node.js range is `^22.22.2 || ^24.15.0 || >=26.0.0`.

```ts
// eslint.config.ts
import { defineConfig } from "@fozy-labs/js-configs/eslint";

export default defineConfig();
```

```ts
// prettier.config.ts (Prettier >=3.5, Node.js >=22.18 with type stripping enabled)
import { defineConfig } from "@fozy-labs/js-configs/prettier";

export default defineConfig();
```

```jsonc
// tsconfig.json
{ "extends": "@fozy-labs/js-configs/typescript", "compilerOptions": { "rootDir": "./src", "outDir": "./dist" }, "include": ["src/**/*"] }
```

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from "vitest/config";
import sharedConfig from "@fozy-labs/js-configs/vitest";
export default mergeConfig(sharedConfig, defineConfig({ test: { coverage: { include: ["src/**"] } } }));
```

```bash
npx js-configs init          # generates .editorconfig, .gitignore, .prettierignore + npm scripts
```

## ESLint

`defineConfig(options?: ESLintConfigOptions, ...extraConfigs: Linter.Config[])` returns a flat config array. Call `defineConfig()` for the base library config, or opt in to React, Feature-Sliced Design, or both.

**What's included:**

- Global ignores: `dist/`, `coverage/`, `node_modules/`, `**/*.test.ts`, `**/*.test.tsx`, `src/__tests__/**`
- `@eslint/js` recommended rules
- `typescript-eslint` strict rules
- 6 custom rule overrides (`no-explicit-any` off, `no-non-null-assertion` off, `no-extraneous-class` off, `no-dynamic-delete` off, `no-invalid-void-type` off, `no-unused-vars` with `^_` ignore patterns)
- `projectService: true` for typed linting
- `eslint-config-prettier` compatibility layer

### Monorepos and custom config filenames

With ESLint 10, each package can have its own `eslint.config.*`. You can run ESLint from the workspace root: ESLint finds each linted file's config, and `defineConfig()` uses that config's directory for the TypeScript project service and the default FSD source directory.

For a custom filename (such as `eslint --config custom.mjs`), pass the root explicitly:

```js
// custom.mjs
import { defineConfig } from "@fozy-labs/js-configs/eslint";

export default defineConfig({ rootDir: import.meta.dirname });
```

### Migrating from the default export

```diff
-import sharedConfig from "@fozy-labs/js-configs/eslint";
-export default [...sharedConfig, { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } }];
+import { defineConfig } from "@fozy-labs/js-configs/eslint";
+export default defineConfig();
```

### Feature-Sliced Design

```ts
// eslint.config.ts
import { defineConfig } from "@fozy-labs/js-configs/eslint";

export default defineConfig({ fsd: true });
```

`fsd: true` uses the project's `src/` directory and the `@/` alias. For a different layout, pass `FsdOptions`, for example `defineConfig({ fsd: { srcDir: "client", alias: "~" } })`. A relative `srcDir` is resolved from the project root. Configure the same alias in TypeScript or your bundler.

- `fsd/layer-boundaries`: imports may go down `app` → `pages` → `widgets` → `features` → `entities` → `shared`. Each folder directly under `pages`, `widgets`, `features`, or `entities` is a slice. Imports within a slice are allowed, and `app` and `shared` allow imports between their own segments. Cross-slice imports on the same layer are forbidden, including `@x`.
- `fsd/public-api`: from outside a slice or the Shared layer, use the slice or segment's `index` entry. For example, `@/entities/user` and `../../shared/ui/index` are allowed; `@/entities/user/model/store` is rejected. `shared/ui` and `shared/lib` may also expose an `index` per component or library, such as `@/shared/ui/button`.

Both rules check literal specifiers in imports (including TypeScript import forms), re-exports, dynamic `import()`, and CommonJS `require()`. They classify alias and relative paths under `srcDir`; other aliases and computed specifiers are outside their scope. The base config's test ignores still apply. For broader project-structure checks, see [Steiger](https://github.com/feature-sliced/steiger), the standalone FSD linter.

### React

```ts
// eslint.config.ts
import { defineConfig } from "@fozy-labs/js-configs/eslint";

export default defineConfig({ react: true });
```

Use `export default defineConfig({ react: true, fsd: true });` for a React app that uses FSD.

The React preset applies `react-hooks` 7's flat `recommended` config to JSX/TSX and JS/TS under `src/`. It checks hook order and effect dependencies and includes the recommended React Compiler rules (such as purity, immutability, and refs) without requiring the compiler. `react-refresh/only-export-components` uses the Vite preset for JSX/TSX, allowing compatible constant exports and compound components. Both plugins are installed with the package.

`eslint-plugin-react` and `eslint-plugin-jsx-a11y` are omitted because their current peer ranges do not include ESLint 10.

For TanStack Router file routes handled by its Vite HMR plugin, append a route-specific override:

```ts
import { defineConfig } from "@fozy-labs/js-configs/eslint";

export default defineConfig({ react: true, fsd: true }, {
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
import { defineConfig } from "@fozy-labs/js-configs/prettier";

export default defineConfig();
```

For `prettier.config.ts`, use Prettier 3.5 or later and Node.js 22.18 or later with type stripping enabled. For older setups supported by the package, use the same code in `prettier.config.mjs`, or in `prettier.config.js` with `"type": "module"`. The package's Prettier peer range remains `^3.0.0`.

### Feature-Sliced Design import order

```ts
// prettier.config.ts
import { defineConfig } from "@fozy-labs/js-configs/prettier";

export default defineConfig({ fsd: true });
```

FSD changes only `importOrder`: builtins → third-party → FSD aliases → parent-relative → sibling-relative. The `@/` layers are sorted top-down (`app` → `pages` → `widgets` → `features` → `entities` → `shared`) in a single block to keep import lists compact.

### Overrides and extra plugins

```ts
// prettier.config.ts
import { defineConfig } from "@fozy-labs/js-configs/prettier";

export default defineConfig(
  { fsd: true },
  { printWidth: 100, plugins: ["prettier-plugin-tailwindcss"] },
);
```

`defineConfig(options?: PrettierConfigOptions, ...overrides: PrettierConfig[])` merges overrides shallowly in order, so the last supplied value wins. `importOrder` replaces the entire import order, and Prettier's per-file `overrides` array is also replaced as a whole. Top-level `plugins` are appended in argument order, with the shared import sorter first. Install extra plugins in your project and keep `prettier-plugin-tailwindcss` last, as required by Tailwind.

### Zero-config base

For the base config without a config file, add to `package.json`:

```json
{
  "prettier": "@fozy-labs/js-configs/prettier"
}
```

The package-name string and the ESM default import still load the base config. To migrate from `@fozy-labs/js-configs/prettier/fsd`, remove the old `prettier` key or import and use `defineConfig({ fsd: true })` in your config file.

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

## Vitest

Uses `mergeConfig` for deep merge composition — Vitest has no native `extends` mechanism.

**What's included:**

- `globals: true`
- `environment: "jsdom"`
- `setupFiles: ["src/__tests__/setup.ts"]`
- `test.include`: `["src/**/*.test.ts", "src/**/*.test.tsx"]`
- `coverage.provider: "v8"` with 80% thresholds (statements, branches, functions, lines)
- `coverage.exclude`: test files, index files, type files
- `pool: "forks"`

**Consumer must add**: `resolve.alias` and `coverage.include` (see [What's NOT in the Shared Config](#whats-not-in-the-shared-config)).

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from "vitest/config";
import { fileURLToPath, URL } from "node:url";
import sharedConfig from "@fozy-labs/js-configs/vitest";

export default mergeConfig(
  sharedConfig,
  defineConfig({
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    test: {
      coverage: {
        include: ["src/**"],
      },
    },
  }),
);
```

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

Pass extra flat configs after the options. They override the presets in the order you pass them. `eslint-config-prettier` runs last to keep conflicting formatting rules disabled.

```ts
import { defineConfig } from "@fozy-labs/js-configs/eslint";

export default defineConfig({ react: true }, {
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-console": "error",
    "@typescript-eslint/no-explicit-any": "error",
  },
});
```

### Change Vitest coverage thresholds

```ts
export default mergeConfig(
  sharedConfig,
  defineConfig({
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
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
import { defineConfig } from "@fozy-labs/js-configs/prettier";

export default defineConfig({}, {
  printWidth: 100,
  singleQuote: true,
});
```

## What's NOT in the Shared Config

The ESLint factory sets `tsconfigRootDir` from the consumer's config directory at runtime. The settings below still depend on the consuming project and must be configured there as needed.

| Setting | Reason |
|---------|--------|
| `resolve.alias` | Vitest/Vite resolves alias paths relative to the config file location — would resolve to `node_modules/@fozy-labs/js-configs/src/` |
| `coverage.include` | Entirely project-specific (`src/common/**` vs `src/core/**`) — no shared default is meaningful |
| `paths` / `rootDir` / `outDir` | TypeScript resolves these relative to the tsconfig file — would resolve incorrectly from `node_modules` |
| `include` / `exclude` | TypeScript `extends` **overwrites** (not merges) these arrays — consumer values would silently disappear |

## Consumer-Side Dependencies

These packages must be installed by the consumer — they are not bundled with or transitively provided by `@fozy-labs/js-configs`:

| Package | Purpose |
|---------|---------|
| `@vitest/coverage-v8` | V8 coverage provider (install the same version as Vitest) |
| `jsdom` | DOM environment for Vitest tests |
| `jiti` | ESLint's default loader for TypeScript config files; optional when using native TypeScript config loading |

Install alongside:

```bash
npm install -D @vitest/coverage-v8 jsdom jiti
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
