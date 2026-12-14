import { antfu, GLOB_SRC } from "@antfu/eslint-config";

import { getConfigRootDir } from "./config-root.js";
import fsdConfig from "./fsd.js";
import { importOrderRule } from "./import-order.js";
import reactConfig from "./react.js";

import type { FsdSettings } from "./fsd.js";
import type {
  OptionsConfig,
  OptionsOverrides,
  OptionsTypescript,
  OptionsTypeScriptParserOptions,
  OptionsTypeScriptWithTypes,
  TypedFlatConfigItem,
} from "@antfu/eslint-config";
import type { Linter } from "eslint";

export type { FsdSettings } from "./fsd.js";

type AntfuOptions = OptionsConfig & Omit<TypedFlatConfigItem, "files" | "ignores">;
type UserConfig = Parameters<typeof antfu>[1];
type Rules = NonNullable<TypedFlatConfigItem["rules"]>;

export type FozyComposer = ReturnType<typeof antfu>;

export interface FozyOptions extends Omit<AntfuOptions, "react" | "typescript"> {
  /**
   * Feature-Sliced Design layer boundaries, public APIs and top-down import
   * order. Pass settings to change the source directory or alias.
   * @default false
   */
  fsd?: boolean | FsdSettings;
  /**
   * React Hooks rules and Vite Fast Refresh checks.
   * @default false
   */
  react?: boolean;
  /**
   * TypeScript support. Type-aware rules use `tsconfig.json` next to the
   * ESLint config by default; pass `{ tsconfigPath: undefined }` to turn
   * them off.
   * @default true
   */
  typescript?: boolean | OptionsTypescript;
}

const TEST_IGNORES = ["**/*.test.ts", "**/*.test.tsx", "src/__tests__/**"];

const TYPESCRIPT_RULES: Rules = {
  // antfu requires return types on every function in `lib` projects,
  // including private methods and local helpers. Opt in per project.
  "ts/explicit-function-return-type": "off",
};

/** Rules whose autofix changes behavior or deletes code. */
const UNSAFE_FIXES: Rules = {
  // Rewrites interface methods to function properties, which makes their
  // parameters contravariant and breaks implementations that relied on it.
  "ts/method-signature-style": "off",
  // Rewrites object type aliases to interfaces, which lose the implicit
  // index signature and stop being assignable to `Record<string, unknown>`.
  "ts/consistent-type-definitions": "off",
};

const TYPE_AWARE_RULES: Rules = {
  // Its autofix adds `async`, so synchronous throws become rejections.
  "ts/promise-function-async": "off",
  "ts/strict-boolean-expressions": "off",
};

/** Libraries work with `any` in generic internals; apps should not. */
const LIB_TYPE_AWARE_RULES: Rules = {
  "ts/no-unsafe-argument": "off",
  "ts/no-unsafe-assignment": "off",
  "ts/no-unsafe-call": "off",
  "ts/no-unsafe-member-access": "off",
  "ts/no-unsafe-return": "off",
};

const STYLE_RULES: Rules = {
  "style/arrow-parens": ["error", "always"],
  "style/brace-style": ["error", "1tbs", { allowSingleLine: false }],
  // Like Prettier: single quotes are fine when they avoid escaping.
  "style/quotes": ["error", "double", { allowTemplateLiterals: "always", avoidEscape: true }],
  // Keeps `} : {` and other line breaks in ternaries as written.
  "style/multiline-ternary": "off",
  "style/max-len": [
    "error",
    {
      code: 120,
      ignoreComments: true,
      ignoreRegExpLiterals: true,
      ignoreStrings: true,
      ignoreTemplateLiterals: true,
      ignoreUrls: true,
    },
  ],
};

function resolveTypescript(
  option: FozyOptions["typescript"],
  rootDir: string | undefined,
  type: FozyOptions["type"],
): false | OptionsTypescript {
  if (option === false) {
    return false;
  }

  const user = (option === true || option === undefined ? {} : option) as OptionsTypeScriptParserOptions
    & OptionsTypeScriptWithTypes
    & OptionsOverrides;

  return {
    tsconfigPath: "tsconfig.json",
    ...user,
    parserOptions: {
      ...(rootDir && { tsconfigRootDir: rootDir }),
      ...user.parserOptions,
    },
    overrides: { ...TYPESCRIPT_RULES, ...UNSAFE_FIXES, ...user.overrides },
    overridesTypeAware: {
      ...TYPE_AWARE_RULES,
      ...(type === "lib" && LIB_TYPE_AWARE_RULES),
      ...user.overridesTypeAware,
    },
  };
}

/**
 * antfu indents JSON, YAML and TOML with `stylistic.indent`; keep them at 2
 * spaces even if a project sets another indent for code.
 */
function dataFormat(option: boolean | OptionsOverrides | undefined, rule: string): boolean | OptionsOverrides {
  if (option === false) {
    return false;
  }
  const user = typeof option === "object" ? option : {};
  return { ...user, overrides: { [rule]: ["error", 2], ...user.overrides } };
}

function resolveIgnores(ignores: AntfuOptions["ignores"]): AntfuOptions["ignores"] {
  if (typeof ignores === "function") {
    return (originals) => ignores([...originals, ...TEST_IGNORES]);
  }
  return [...TEST_IGNORES, ...(ignores ?? [])];
}

/**
 * Builds the shared ESLint config on top of `@antfu/eslint-config`. ESLint
 * Stylistic formats the code instead of Prettier, so line breaks you write
 * are kept. Extra arguments are flat configs appended after the preset.
 */
export function fozy(options: FozyOptions = {}, ...userConfigs: UserConfig[]): FozyComposer {
  const rootDir = getConfigRootDir();
  const { fsd = false, react = false, typescript, ...rest } = options;
  const fsdSettings = typeof fsd === "object" ? fsd : {};
  const stylistic = rest.stylistic ?? true;

  const configs: UserConfig[] = [
    {
      name: "@fozy-labs/js-configs/rules",
      files: [GLOB_SRC],
      rules: {
        "curly": ["error", "multi-line", "consistent"],
        // Removes `= undefined`, which TypeScript then reports as
        // "used before being assigned".
        "no-undef-init": "off",
        "perfectionist/sort-imports": importOrderRule({
          alias: fsdSettings.alias ?? "@",
          fsd: fsd !== false,
        }),
        ...(stylistic !== false && STYLE_RULES),
      },
    },
  ];

  if (react) {
    configs.push(reactConfig);
  }

  if (fsd !== false) {
    configs.push({
      ...fsdConfig,
      settings: { fsd: { ...(rootDir && { rootDir }), ...fsdSettings } },
    });
  }

  const composer = antfu(
    {
      lessOpinionated: true,
      ...rest,
      ignores: resolveIgnores(rest.ignores),
      jsonc: dataFormat(rest.jsonc, "jsonc/indent"),
      yaml: dataFormat(rest.yaml, "yaml/indent"),
      toml: dataFormat(rest.toml, "toml/indent"),
      react: false,
      stylistic:
                stylistic === false
                  ? false
                  : {
                    indent: 2,
                    quotes: "double",
                    semi: true,
                    braceStyle: "1tbs",
                    ...(typeof stylistic === "object" && stylistic),
                  },
      typescript: resolveTypescript(typescript, rootDir, rest.type),
    },
    ...configs,
    ...userConfigs,
  )
  // Reported without a fix: the fix deletes the text on the tag line
  // (`@internal Description`) instead of moving it above the tag.
    .disableRulesFix(["jsdoc/empty-tags"]);

  if (stylistic === false) {
    return composer;
  }

  // antfu offsets ternary branches by an extra level; keep the contents of an
  // object branch one level past its `?`.
  return composer.override("antfu/stylistic/rules", (config) => {
    const [severity, size, options] = config.rules?.["style/indent"] as [Linter.RuleSeverity, number, object];
    return {
      ...config,
      rules: { ...config.rules, "style/indent": [severity, size, { ...options, offsetTernaryExpressions: false }] },
    };
  });
}

/** Building blocks for configs that do not use the `fozy()` factory. */
export const configs = {
  get react(): Linter.Config[] {
    return reactConfig;
  },
  get fsd(): Linter.Config[] {
    const rootDir = getConfigRootDir();
    return [
      {
        ...fsdConfig,
        ...(rootDir && { settings: { fsd: { rootDir } } }),
      },
    ];
  },
};

export default fozy;
