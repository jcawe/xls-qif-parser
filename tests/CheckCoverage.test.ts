const path = require("path");
const { findFailures } = require("../scripts/check-coverage");

const metric = (pct: number, total = 10) => ({ pct, total });
const entry = (pct: number) => ({
    lines: metric(pct), statements: metric(pct), functions: metric(pct), branches: metric(100),
});
const summary = (value: object) => ({ [path.resolve("/repo", "src/a.ts")]: value });

describe("check-coverage", () => {
    it("accepts a changed file at the minimum", () => {
        expect(findFailures(summary(entry(80)), ["src/a.ts"], "/repo")).toEqual([]);
    });

    it("reports every metric below the minimum", () => {
        expect(findFailures(summary(entry(79)), ["src/a.ts"], "/repo")).toHaveLength(3);
    });

    it("ignores a metric with nothing to cover", () => {
        const value = { ...entry(100), branches: metric(0, 0) };
        expect(findFailures(summary(value), ["src/a.ts"], "/repo")).toEqual([]);
    });

    it("reports a changed file without coverage data", () => {
        expect(findFailures({}, ["src/a.ts"], "/repo")).toEqual(["src/a.ts: no coverage data"]);
    });

    it("ignores files that did not change", () => {
        expect(findFailures(summary(entry(0)), [], "/repo")).toEqual([]);
    });
});
