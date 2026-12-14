# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [SemVer](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.3.1] - 2026-12-14

### Changed

- Code is indented with 2 spaces instead of 4; run `eslint --fix` once.

### Fixed

- Object branches of a ternary are indented one level past `?`, not two; `} : {` is kept.

## [0.3.0] - 2026-12-14

### Changed

- **Breaking:** the ESLint preset is built on `@antfu/eslint-config` and formats code instead of Prettier. The default export is the `fozy()` factory; `configs.base` is removed. See [Migrating from 0.2.x](../README.md#migrating-from-02x).
- **Breaking:** rule prefixes follow antfu, e.g. `ts/*` instead of `@typescript-eslint/*`.
- `type: "lib"` allows `any`; `"app"` (default) reports its unsafe use.

### Removed

- **Breaking:** `@fozy-labs/js-configs/prettier` and the `prettier` peer dependency.

## [0.2.0] - 2026-12-08

### Changed

- **Breaking:** requires ESLint 10 and Node.js `^22.13.0 || >=24.0.0`.
- **Breaking:** `/eslint` exports `{ configs }`; use `defineConfig({ extends: [fozy.configs.base] })`.
- **Breaking:** requires Vitest 5; the preset no longer sets `setupFiles` or `test.include`.

### Added

- ESLint `configs.fsd` (FSD layers and public APIs) and `configs.react`.
- Prettier `fsd` config with FSD import order.
- Vitest `node` and `dom` presets with `resolve.tsconfigPaths`.
- TypeScript 6 support.

### Fixed

- React Hooks rules also check JS and JSX files.
- Prettier 3.0 can load the config from `package.json`.
- pnpm projects no longer need to hoist the import sorter.
- `"."` and `".."` imports are sorted with relative imports.
- FSD rules work with symlinked `eslint.config.*` files.
- `fsd/public-api` handles sibling files that shadow an index, and `index.d.ts` entries in `shared/ui` and `shared/lib`.

### Removed

- **Breaking:** the `js-configs init` CLI.

## [0.1.3] - 2026-03-20

First npm release after 0.1.0. Includes 0.1.1 and 0.1.2.

## [0.1.2] - 2026-03-20

Not published. No package changes.

## [0.1.1] - 2026-03-20

Not published.

### Added

- `engines.node`: `>=22.0.0`.

### Fixed

- Import sorting in files with decorators.

## [0.1.0] - 2026-03-19

### Added

- ESLint, Prettier, TypeScript (base and test) and Vitest configs.
- `js-configs init` CLI.

[Unreleased]: https://github.com/fozy-labs/js-configs/compare/v0.3.1...HEAD
[0.3.1]: https://github.com/fozy-labs/js-configs/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/fozy-labs/js-configs/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/fozy-labs/js-configs/compare/v0.1.3...v0.2.0
[0.1.3]: https://github.com/fozy-labs/js-configs/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/fozy-labs/js-configs/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/fozy-labs/js-configs/compare/56f5adb...v0.1.1
[0.1.0]: https://github.com/fozy-labs/js-configs/tree/56f5adb
