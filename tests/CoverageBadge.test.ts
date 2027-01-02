const { createBadge } = require("../scripts/coverage-badge");

const summary = (pct: number | string) => ({ total: { lines: { pct } } });

describe("coverage-badge", () => {
    it("creates a badge in the format shields.io expects", () => {
        expect(createBadge(summary(95))).toEqual({
            color: "brightgreen", label: "coverage", message: "95%", schemaVersion: 1,
        });
    });

    it("rounds down, so it never shows more than the real coverage", () => {
        expect(createBadge(summary(89.99))).toMatchObject({ color: "green", message: "89%" });
    });

    [[100, "brightgreen"], [90, "brightgreen"], [80, "green"], [79, "yellow"], [60, "yellow"], [59, "red"], [0, "red"]]
        .forEach(([pct, color]) => it(`is ${color} at ${pct}%`, () => {
            expect(createBadge(summary(pct)).color).toBe(color);
        }));

    it("shows an unknown coverage when there is nothing to cover", () => {
        expect(createBadge(summary("Unknown"))).toMatchObject({ color: "lightgrey", message: "unknown" });
    });
});
