import fozy from "../eslint/index.js";
import { node as vitestNode } from "../vitest/index.js";

describe("Config snapshots", () => {
    // T15: the preset's own blocks; the antfu base is covered by its own versioning.
    it("eslint config matches snapshot", async () => {
        const configs = await fozy({ fsd: true, react: true });
        const own = configs
            .filter(({ name }) => name?.startsWith("@fozy-labs/js-configs"))
            .map(({ name, files, rules }) => ({ name, files, rules }));
        expect(own).toMatchSnapshot();
    });

    // T17: Vitest config snapshot
    it("vitest config matches snapshot", () => {
        expect(vitestNode).toMatchSnapshot();
    });
});
