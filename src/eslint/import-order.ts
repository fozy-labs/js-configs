import type { Linter } from "eslint";

const FSD_LAYERS = ["app", "pages", "widgets", "features", "entities", "shared"];

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Import order: Node built-ins, packages, the source alias, parent and then
 * sibling imports, with type-only imports last. Groups are separated by a
 * blank line. With FSD, alias imports are ordered top-down by layer in a
 * single block.
 */
export function importOrderRule(options: { alias: string; fsd: boolean }): Linter.RuleEntry {
    const alias = escapeRegExp(options.alias.replace(/\/+$/, ""));
    // Alias imports outside the layers (`@/lib`) close the layer block.
    const aliasGroups = options.fsd
        ? [...FSD_LAYERS.map((layer) => `fsd-${layer}`), "value-internal"].flatMap((group, index) =>
                index === 0 ? [group] : [{ newlinesBetween: 0 }, group],
            )
        : ["value-internal"];

    return [
        "error",
        {
            type: "natural",
            order: "asc",
            internalPattern: [`^${alias}/`],
            newlinesBetween: 1,
            customGroups: options.fsd
                ? FSD_LAYERS.map((layer) => ({
                        groupName: `fsd-${layer}`,
                        elementNamePattern: `^${alias}/${layer}(/|$)`,
                        modifiers: ["value"],
                    }))
                : [],
            groups: [
                "value-builtin",
                "value-external",
                ...aliasGroups,
                "value-parent",
                ["value-sibling", "value-index"],
                "type-import",
                "side-effect",
                "side-effect-style",
                "unknown",
            ],
        },
    ];
}
