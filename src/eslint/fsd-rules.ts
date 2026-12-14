import { realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

import type { FsdSettings } from "./fsd.js";
import type { ESLint, Rule } from "eslint";

const layers = ["app", "pages", "widgets", "features", "entities", "shared"];
// TypeScript tries these files before a directory index for a bare module path.
const implicitExtensions = [".ts", ".tsx", ".d.ts", ".js", ".jsx"];
// ESLint 10's config file names, in its lookup order.
const configFiles = [
    "eslint.config.js",
    "eslint.config.mjs",
    "eslint.config.cjs",
    "eslint.config.ts",
    "eslint.config.mts",
    "eslint.config.cts",
];
const indexFiles = [
    "index.js",
    "index.jsx",
    "index.cjs",
    "index.mjs",
    "index.ts",
    "index.tsx",
    "index.cts",
    "index.mts",
    "index.d.ts",
];

function isIndex(name: string): boolean {
    return name === "index" || indexFiles.includes(name);
}

interface Location {
    layer: string;
    rank: number;
    unit: string | undefined;
    rest: string[];
}

function classify(path: string): Location {
    const [layer, unit, ...rest] = path.split(sep);
    const rank = layers.indexOf(layer);
    return { layer, rank, unit, rest };
}

interface Dependency {
    node: Rule.Node;
    specifier: string;
    from: Location;
    to: Location;
    target: string;
    directoryOnly: boolean;
    aliasPrefix: string;
}

function isSlicedLayer(layer: string): boolean {
    return layer !== "app" && layer !== "shared";
}

function label({ layer, unit }: Location): string {
    return isSlicedLayer(layer) && unit ? `${layer}/${unit}` : layer;
}

function importPath(node: Rule.Node): string | undefined {
    if (node.type === "Literal" && typeof node.value === "string") {
        return node.value;
    }
    if (node.type === "TemplateLiteral" && node.expressions.length === 0) {
        return node.quasis[0].value.cooked ?? undefined;
    }
}

function realPath(path: string): string | undefined {
    try {
        return realpathSync(path);
    } catch {
        return undefined;
    }
}

/**
 * Node loads eslint.config.js/.mjs through its real path, so a config shared via
 * symlinks infers the symlink target's directory. ESLint itself uses the nearest
 * config above the linted file; if that config resolves to the inferred one, use
 * the directory where ESLint found it.
 */
function getConfigDir(filename: string, inferredDir: string): string {
    const inferred = realPath(inferredDir);
    for (let dir = dirname(filename); ; dir = dirname(dir)) {
        const config = configFiles
            .map((name) => join(dir, name))
            .find((file) => isFile(file));
        if (config) {
            const target = realPath(config);
            return target && dirname(target) === inferred ? dir : inferredDir;
        }
        if (dirname(dir) === dir) return inferredDir;
    }
}

function checkImports(
    context: Rule.RuleContext,
    check: (dependency: Dependency) => void,
): Rule.RuleListener {
    const settings = context.settings.fsd as
        (FsdSettings & { rootDir?: string }) | undefined;
    const filename = context.physicalFilename;
    const { srcDir = "src", alias = "@" } = settings ?? {};
    const rootDir = settings?.rootDir
        ? getConfigDir(filename, settings.rootDir)
        : context.cwd;
    const root = resolve(rootDir, srcDir);
    const sourcePath = relative(root, filename);
    if (
        isAbsolute(sourcePath)
        || sourcePath.startsWith(`..${sep}`)
        || sourcePath === ".."
    ) {
        return {};
    }

    const from = classify(sourcePath);
    const aliasPrefix = `${alias.replace(/\/+$/, "")}/`;
    const directory = dirname(filename);
    const visit = (node: Rule.Node): void => {
        const specifier = importPath(node);
        if (!specifier) return;

        const aliased = specifier.startsWith(aliasPrefix);
        const path = (
            aliased ? specifier.slice(aliasPrefix.length) : specifier
        ).split(/[?#]/, 1)[0];
        if (!aliased && !/^\.{1,2}(?:\/|$)/.test(path)) return;

        const target = aliased ? join(root, path) : resolve(directory, path);
        const to = classify(relative(root, target));
        if (to.rank !== -1) {
            check({
                node,
                specifier,
                from,
                to,
                target,
                // TS normalizes dot segments during alias substitution.
                directoryOnly:
                    path.endsWith("/")
                    || (!aliased && /(?:^|\/)\.{1,2}$/.test(path)),
                aliasPrefix,
            });
        }
    };

    return {
        ":matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression, TSImportType) > *.source":
            visit,
        "TSExternalModuleReference > *.expression": visit,
        "CallExpression[callee.type='Identifier'][callee.name='require'][arguments.length=1] > *.arguments": function (
            node: Rule.Node,
        ) {
            const call = node.parent as Extract<
                Rule.Node,
                { type: "CallExpression" }
            >;
            const { callee } = call;
            const scope = context.sourceCode.getScope(call);
            const reference = scope.references.find(
                ({ identifier }) => identifier === callee,
            );
            if (!reference?.resolved?.defs.length) visit(node);
        },
    };
}

const layerBoundaries: Rule.RuleModule = {
    meta: {
        type: "problem",
        schema: [],
        messages: {
            crossSlice:
                '"{{from}}" cannot import another slice on the same layer ("{{to}}").',
            upward: '"{{from}}" cannot import from the higher layer "{{to}}".',
        },
    },
    create(context) {
        return checkImports(context, ({ node, from, to }) => {
            if (from.rank === -1 || to.rank > from.rank) return;

            if (from.rank === to.rank) {
                if (!isSlicedLayer(from.layer) || from.unit === to.unit) return;
                context.report({
                    node,
                    messageId: "crossSlice",
                    data: { from: label(from), to: label(to) },
                });
            } else {
                context.report({
                    node,
                    messageId: "upward",
                    data: { from: label(from), to: to.layer },
                });
            }
        });
    },
};

function isFile(path: string): boolean {
    try {
        return statSync(path, { throwIfNoEntry: false })?.isFile() === true;
    } catch {
        // An inaccessible or invalid path is not a known entry point.
        return false;
    }
}

function hasSharedSubmoduleEntry(
    { layer, unit, rest }: Location,
    target: string,
): boolean {
    if (layer !== "shared" || (unit !== "ui" && unit !== "lib")) return false;
    const [submodule, index, ...deeper] = rest;
    if (!submodule || deeper.length || (index && !isIndex(index))) return false;
    const directory = index ? dirname(target) : target;
    return indexFiles.some((file) => isFile(join(directory, file)));
}

const publicApi: Rule.RuleModule = {
    meta: {
        type: "problem",
        schema: [],
        messages: {
            deep: 'Import "{{specifier}}" through the public API at "{{entry}}".',
            layer: 'Import a public API from "{{layer}}" instead of the layer root ("{{specifier}}").',
            shadowed:
                'Import "{{specifier}}" through an explicit public index. A sibling file takes precedence over the directory.',
        },
    },
    create(context) {
        return checkImports(
            context,
            ({
                node,
                specifier,
                from,
                to,
                target,
                directoryOnly,
                aliasPrefix,
            }) => {
                if (to.layer === "app") return;
                if (
                    from.layer === to.layer
                    && (to.layer === "shared" || from.unit === to.unit)
                ) {
                    return;
                }

                if (
                    !to.unit
                    || isIndex(to.unit)
                    || (to.rest.length === 0 && /\.[cm]?[jt]sx?$/.test(to.unit))
                ) {
                    context.report({
                        node,
                        messageId: "layer",
                        data: { layer: to.layer, specifier },
                    });
                    return;
                }
                const explicitIndex = isIndex(to.rest.at(-1) ?? "");
                if (
                    to.rest.length === 0
                    || (to.rest.length === 1 && explicitIndex)
                    || hasSharedSubmoduleEntry(to, target)
                ) {
                    if (
                        !explicitIndex
                        && !directoryOnly
                        && implicitExtensions.some((ext) => isFile(target + ext))
                    ) {
                        context.report({
                            node,
                            messageId: "shadowed",
                            data: { specifier },
                        });
                    }
                    return;
                }

                context.report({
                    node,
                    messageId: "deep",
                    data: {
                        specifier,
                        entry: `${aliasPrefix}${to.layer}/${to.unit}`,
                    },
                });
            },
        );
    },
};

const plugin: ESLint.Plugin = {
    meta: { name: "@fozy-labs/js-configs/fsd" },
    rules: { "layer-boundaries": layerBoundaries, "public-api": publicApi },
};

export default plugin;
