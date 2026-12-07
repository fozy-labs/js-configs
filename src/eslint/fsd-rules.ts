import { statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

import type { ESLint, Rule } from "eslint";
import type { FsdOptions } from "./fsd.js";

const layers = ["app", "pages", "widgets", "features", "entities", "shared"];
const indexFiles = [
    "index.js",
    "index.jsx",
    "index.cjs",
    "index.mjs",
    "index.ts",
    "index.tsx",
    "index.cts",
    "index.mts",
];

function isIndex(name: string) {
    return name === "index" || indexFiles.includes(name);
}

function classify(path: string) {
    const [layer, unit, ...rest] = path.split(sep);
    const rank = layers.indexOf(layer);
    return { layer, rank, unit, rest };
}

type Location = ReturnType<typeof classify>;

interface Dependency {
    node: Rule.Node;
    specifier: string;
    from: Location;
    to: Location;
    target: string;
    alias: string;
}

function isSlicedLayer(layer: string) {
    return layer !== "app" && layer !== "shared";
}

function label({ layer, unit }: Location) {
    return isSlicedLayer(layer) && unit ? `${layer}/${unit}` : layer;
}

function importPath(node: Rule.Node) {
    if (node.type === "Literal" && typeof node.value === "string")
        return node.value;
    if (node.type === "TemplateLiteral" && node.expressions.length === 0)
        return node.quasis[0].value.cooked;
}

function checkImports(
    context: Rule.RuleContext,
    check: (dependency: Dependency) => void,
): Rule.RuleListener {
    const [{ srcDir = "src", alias = "@" } = {}] = context.options as [
        FsdOptions?,
    ];
    const root = resolve(context.cwd, srcDir);
    const filename = context.physicalFilename;
    const sourcePath = relative(root, filename);
    if (
        isAbsolute(sourcePath) ||
        sourcePath.startsWith(`..${sep}`) ||
        sourcePath === ".."
    )
        return {};

    const from = classify(sourcePath);
    const aliasPrefix = `${alias}/`;
    const directory = dirname(filename);
    const visit = (node: Rule.Node) => {
        const specifier = importPath(node);
        if (!specifier) return;

        const aliased = specifier.startsWith(aliasPrefix);
        const path = (
            aliased ? specifier.slice(aliasPrefix.length) : specifier
        ).split(/[?#]/, 1)[0];
        if (!aliased && !/^\.{1,2}(\/|$)/.test(path)) return;

        const target = aliased ? join(root, path) : resolve(directory, path);
        const to = classify(relative(root, target));
        if (to.rank !== -1) check({ node, specifier, from, to, target, alias });
    };

    return {
        ":matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression, TSImportType) > *.source":
            visit,
        "TSExternalModuleReference > *.expression": visit,
        "CallExpression[callee.type='Identifier'][callee.name='require'][arguments.length=1] > *.arguments"(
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

const optionSchema = [
    {
        type: "object" as const,
        properties: { srcDir: { type: "string" }, alias: { type: "string" } },
        additionalProperties: false,
    },
];

const layerBoundaries: Rule.RuleModule = {
    meta: {
        type: "problem",
        schema: optionSchema,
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

function hasSharedSubmoduleEntry(
    { layer, unit, rest }: Location,
    target: string,
) {
    if (layer !== "shared" || (unit !== "ui" && unit !== "lib")) return false;
    const [submodule, index, ...deeper] = rest;
    if (!submodule || deeper.length || (index && !isIndex(index))) return false;
    const directory = index ? dirname(target) : target;
    return indexFiles.some((file) =>
        statSync(join(directory, file), { throwIfNoEntry: false })?.isFile(),
    );
}

const publicApi: Rule.RuleModule = {
    meta: {
        type: "problem",
        schema: optionSchema,
        messages: {
            deep: 'Import "{{specifier}}" through the public API at "{{entry}}".',
            layer: 'Import a public API from "{{layer}}" instead of the layer root ("{{specifier}}").',
        },
    },
    create(context) {
        return checkImports(
            context,
            ({ node, specifier, from, to, target, alias }) => {
                if (to.layer === "app") return;
                if (
                    from.layer === to.layer &&
                    (to.layer === "shared" || from.unit === to.unit)
                )
                    return;

                if (
                    !to.unit ||
                    isIndex(to.unit) ||
                    (to.rest.length === 0 && /\.[cm]?[jt]sx?$/.test(to.unit))
                ) {
                    context.report({
                        node,
                        messageId: "layer",
                        data: { layer: to.layer, specifier },
                    });
                    return;
                }
                if (
                    to.rest.length === 0 ||
                    (to.rest.length === 1 && isIndex(to.rest[0]))
                )
                    return;
                if (hasSharedSubmoduleEntry(to, target)) return;

                context.report({
                    node,
                    messageId: "deep",
                    data: {
                        specifier,
                        entry: `${alias}/${to.layer}/${to.unit}`,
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
