# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- **Breaking:** the ESLint preset is now built on `@antfu/eslint-config` 10 and formats code with ESLint Stylistic. The default export of `@fozy-labs/js-configs/eslint` is the `fozy(options, ...configs)` factory; `configs.base` was removed. Use `fozy({ fsd: true, react: true })` instead of `defineConfig({ extends: [...] })`. `configs.fsd` and `configs.react` remain as plain flat configs.
- **Breaking:** rule names use antfu's prefixes (`ts/*` instead of `@typescript-eslint/*`, `style/*`, `import/*`, `node/*`, `test/*`). Update overrides and `eslint-disable` comments.
- **Breaking:** the style is now enforced by ESLint: 4 spaces (2 in JSON, YAML and TOML), double quotes (single quotes allowed to avoid escaping), semicolons, trailing commas in multi-line literals, and a 120-character limit that is reported but not wrapped. Line breaks in your code are kept. Single-line blocks are expanded; brace-less one-line statements are allowed. Imports are sorted with `perfectionist/sort-imports` in the previous group order, with type-only imports last; with `fsd`, alias imports are sorted by layer.
- The `type` option selects the strictness of type-aware rules: `"app"` (default) reports unsafe `any` use, `"lib"` allows it. `ts/explicit-function-return-type` is off in both modes. `ts/strict-boolean-expressions` and `ts/promise-function-async` are off. Rules whose autofix changes behavior are off: `ts/method-signature-style`, `ts/consistent-type-definitions` and `no-undef-init`. `jsdoc/empty-tags` still warns, but its autofix, which deletes the text after a tag such as `@internal`, is disabled.

### Removed

- **Breaking:** the Prettier presets (`@fozy-labs/js-configs/prettier`) and the `prettier` peer dependency. Remove the `"prettier"` key or `prettier.config.*` and run `eslint --fix` once.
- Dependencies on `@eslint/js`, `typescript-eslint`, `eslint-config-prettier` and `@ianvs/prettier-plugin-sort-imports`.

## [0.2.0] - 2026-12-08

### Changed

- **Breaking:** the shared ESLint config now requires ESLint 10 (`@eslint/js` 10); the `eslint` peer range is `^10.0.0`. Its recommended preset adds `no-unassigned-vars`, `no-useless-assignment` and `preserve-caught-error` as errors, which can report new problems in consumer code. ESLint 10 only loads flat config and looks it up relative to each linted file.
- **Breaking:** `@fozy-labs/js-configs/eslint` now defaults to a plugin-like object with `configs`. Migrate from the 0.1.x array to `defineConfig({ extends: [fozy.configs.base] })` using `defineConfig` from `eslint/config`. The presets infer the project directory from `eslint.config.*`, including per-package configs in monorepos.
- **Breaking:** the Vitest peer is now `^5.0.0`. The preset no longer sets `setupFiles` or narrows `test.include`; configure these in `vitest.config.ts` if you relied on the previous values. The default export still uses `jsdom`.
- **Breaking:** `engines.node` is now `^22.13.0 || >=24.0.0` (required by ESLint 10).
- Updated `typescript-eslint` to 8.74, `eslint-config-prettier` to 10.1.9 and `@ianvs/prettier-plugin-sort-imports` to 4.7.1.
- `LICENSE`: the copyright holder is now Vladimir Panev (previously fozy-labs).
- Development: `npm test` now type-checks the test sources (`tsc --project tsconfig.test.json`) before running Vitest. The separate `ts-check:tests` script was removed.

### Added

- Named Prettier `base` and `fsd` config objects. `fsd` adds top-down Feature-Sliced Design import sorting; the default export and `package.json` string still load the base config.
- ESLint `configs.fsd` checks Feature-Sliced Design layer boundaries and public APIs for alias and relative imports. Override its source directory and alias with `settings.fsd`.
- ESLint `configs.react` enables recommended React Hooks rules and Vite Fast Refresh checks.
- Named Vitest `node` and `dom` presets. Both enable Vite 8's native `resolve.tsconfigPaths`, so aliases can be declared once in TypeScript. Projects whose `tsconfig.json` excludes tests point Vite at `tsconfig.test.json` with the `tsconfig` option (Vite ≥ 8.3).
- Support for TypeScript 6 alongside TypeScript 5 (peer range `^5.0.0 || ^6.0.0`). The shared TypeScript configs are unchanged; the README describes project-level migration steps (`baseUrl` removal, explicit `rootDir` and `types`).
- Development toolchain: TypeScript 6, Vitest 5, jsdom 31, ESLint 10.

### Fixed

- The ESLint base preset enables the TypeScript project service only for TypeScript files, so React Hooks rules can check JavaScript and JSX files outside the TS project.
- The shared Prettier config can now be loaded from `package.json` (`"prettier": "@fozy-labs/js-configs/prettier"`) by Prettier 3.0, which resolves configs through CommonJS (new `require` export condition).
- The shared Prettier config resolves its import-sorting plugin from its own dependencies, so pnpm projects can sort imports without hoisting the plugin or declaring it directly.
- The base Prettier import order now groups bare `".."` and `"."` imports with parent and sibling imports instead of third-party packages. Files with such imports are reordered on the next format.
- The FSD rules no longer skip packages whose `eslint.config.js`/`.mjs` is a symlink to a shared config. Node loads such configs through their real path, so `srcDir` is now resolved from the package where ESLint found the link.
- `fsd/public-api` reports imports that resolve to a sibling source file instead of the slice, Shared segment, or Shared submodule index.
- `fsd/public-api` accepts `shared/ui` and `shared/lib` submodules whose public API is an `index.d.ts` declaration file.

### Removed

- **Breaking:** the `js-configs` CLI (`js-configs init`) and its `.editorconfig`, `.gitignore` and `.prettierignore` templates and npm scripts. Projects that already ran it keep the generated files; copy them from an existing project for new ones.
- Repository-only: GitHub Actions workflows (CI and tag-triggered npm publish), Dependabot configuration and AI-assistant instructions (`.github/`), and internal design notes (`.thoughts/`). The published package is unaffected. Releases are now built and published manually.

## [0.1.3] - 2026-03-20

The first release on npm after 0.1.0. It contains the changes from 0.1.1 and 0.1.2, which were tagged but never published. The package contents are the same as in 0.1.2.

### Fixed

- Repository-only: the npm publish workflow now passes `NODE_AUTH_TOKEN`, so tagged releases can be published.

## [0.1.2] - 2026-03-20

_Tagged in git but not published to npm. The changes are included in 0.1.3._

There are no functional changes to the package.

### Changed

- Repository-only: test fixtures (`src/__tests__/fixtures/`) are excluded from Prettier, and the GitHub Actions `actions/checkout` and `actions/setup-node` versions were updated.

## [0.1.1] - 2026-03-20

_Tagged in git but not published to npm. The changes are included in 0.1.3._

### Added

- `engines` field in `package.json`: Node.js `>=22.0.0`.

### Fixed

- Prettier config (`@fozy-labs/js-configs/prettier`): import sorting now handles files with TC39 stage 3 decorators. `importOrderParserPlugins` is set to `["typescript", "jsx", '["decorators", { "decoratorsBeforeExport": true }]']`. Projects that use legacy (`experimentalDecorators`) decorator syntax may need to override `importOrderParserPlugins`.

## [0.1.0] - 2026-03-19

### Added

- Shared ESLint flat config (`@fozy-labs/js-configs/eslint`) — `@eslint/js` recommended, `typescript-eslint` strict, 6 custom rule overrides (`no-explicit-any` off, `no-non-null-assertion` off, `no-extraneous-class` off, `no-dynamic-delete` off, `no-invalid-void-type` off, `no-unused-vars` with `^_` patterns), `projectService: true`, `eslint-config-prettier`
- Shared Prettier config (`@fozy-labs/js-configs/prettier`) — `tabWidth: 4`, `printWidth: 120`, import sorting via `@ianvs/prettier-plugin-sort-imports` (builtins → third-party → `@/` alias → relative)
- Shared TypeScript base config (`@fozy-labs/js-configs/typescript`) — 13 `compilerOptions`: `target: ESNext`, `module: ESNext`, `lib: [DOM, ESNext]`, `strict: true`, `esModuleInterop: true`, `skipLibCheck: true`, `forceConsistentCasingInFileNames: true`, `moduleResolution: bundler`, `resolveJsonModule: true`, `isolatedModules: true`, `noEmitOnError: true`, `declaration: true`, `jsx: react-jsx`
- Shared TypeScript test config (`@fozy-labs/js-configs/typescript/test`) — `types: ["vitest/globals"]`, `noEmit: true`
- Shared Vitest config (`@fozy-labs/js-configs/vitest`) — `globals: true`, `environment: "jsdom"`, `setupFiles: ["src/__tests__/setup.ts"]`, `test.include` for `.test.ts`/`.test.tsx`, `coverage.provider: "v8"` with 80% thresholds, `coverage.exclude` for test/index/type files, `pool: "forks"`
- CLI tool (`js-configs init [--force]`) — generates `.editorconfig`, `.gitignore`, `.prettierignore` from canonical templates; scaffolds 10 npm scripts (`build`, `build:watch`, `ts-check`, `test`, `test:watch`, `test:coverage`, `lint`, `lint:fix`, `format`, `format:check`)

### Design Decisions

- The ESLint config is exported as a plain `Linter.Config[]` array, so it works with `tseslint.config()`, `defineConfig()` or a raw array.
- Path-dependent settings are left to the consumer because they would resolve relative to `node_modules` (see "What's NOT in the Shared Config" in the README):
  - `tsconfigRootDir` is not set in the ESLint config.
  - `resolve.alias` is not set in the Vitest config.
  - `include`/`exclude` are not set in the tsconfigs because `extends` overwrites these arrays instead of merging them.
- `coverage.include` is not set in the Vitest config because it is project-specific.
- `.tsx` patterns are included unconditionally in the ESLint and Vitest file globs. They have no effect in projects without TSX files.
- Semver policy: additions are minor, changes and removals are major (see "Semver Policy" in the README).
- Peer dependency ranges use `^major.0.0`.

[Unreleased]: https://github.com/fozy-labs/js-configs/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/fozy-labs/js-configs/compare/v0.1.3...v0.2.0
[0.1.3]: https://github.com/fozy-labs/js-configs/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/fozy-labs/js-configs/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/fozy-labs/js-configs/compare/56f5adb...v0.1.1
[0.1.0]: https://github.com/fozy-labs/js-configs/tree/56f5adb
