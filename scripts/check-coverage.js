// Fails when a source file changed since the base branch has less than 80% coverage.
// Usage: node scripts/check-coverage.js [base ref]
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const MINIMUM = 80;
const METRICS = ["lines", "statements", "functions", "branches"];

// Jest reports nothing for files without executable code, such as interfaces
function hasCode(source) {
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, removeComments: true } });

    return outputText
        .replace('"use strict";', "")
        .replace('Object.defineProperty(exports, "__esModule", { value: true });', "")
        .trim() !== "";
}

const fileHasCode = (file) => hasCode(fs.readFileSync(file, "utf8"));

function findFailures(summary, files, root, needsCoverage = fileHasCode) {
    const failures = [];

    files.forEach((file) => {
        const entry = summary[path.resolve(root, file)];

        if (!entry) {
            if (needsCoverage(file)) { failures.push(`${file}: no coverage data`); }
            return;
        }

        METRICS.filter((metric) => entry[metric].total > 0 && entry[metric].pct < MINIMUM)
            .forEach((metric) => failures.push(`${file}: ${metric} ${entry[metric].pct}% < ${MINIMUM}%`));
    });

    return failures;
}

function changedSources(base) {
    const args = ["diff", "--name-only", "--diff-filter=AMR", `${base}...HEAD`, "--", "src"];

    return execFileSync("git", args, { encoding: "utf8" })
        .split("\n")
        .filter((file) => file.endsWith(".ts") && !file.endsWith(".d.ts"));
}

function main() {
    const base = process.argv[2] || "origin/master";
    const summary = JSON.parse(fs.readFileSync("coverage/coverage-summary.json", "utf8"));
    const failures = findFailures(summary, changedSources(base), process.cwd());

    if (failures.length) {
        console.error(failures.join("\n"));
        process.exit(1);
    }

    console.log(`Changed source files have at least ${MINIMUM}% coverage`);
}

if (require.main === module) { main(); }

module.exports = { findFailures, hasCode };
