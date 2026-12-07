import { readMessage } from "@/read-message";

vi.mock("@/message.js", async (importOriginal) => {
    const original = await importOriginal<typeof import("@/message.js")>();
    return { getMessage: () => `${original.getMessage()} (mocked)` };
});

it("resolves imports and mocks using tsconfig paths", () => {
    expect(readMessage()).toBe("original (mocked)");
});

it("runs in the preset's environment", () => {
    if (process.env.FIXTURE_ENVIRONMENT === "jsdom") {
        expect(document.createElement("div").tagName).toBe("DIV");
    } else {
        expect(typeof document).toBe("undefined");
    }
});
