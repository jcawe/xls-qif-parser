// Turns the Jest coverage summary into the JSON that the README coverage badge reads.
// Format: https://shields.io/badges/endpoint-badge
// Usage: node scripts/coverage-badge.js <output file>
const fs = require("fs");
const path = require("path");

const COLORS = [[90, "brightgreen"], [80, "green"], [60, "yellow"], [0, "red"]];

function createBadge(summary) {
    const { pct } = summary.total.lines;

    // Jest reports "Unknown" when there are no lines to cover
    if (typeof pct !== "number") {
        return { schemaVersion: 1, label: "coverage", message: "unknown", color: "lightgrey" };
    }

    const [, color] = COLORS.find(([minimum]) => pct >= minimum);

    // Rounded down so the badge never shows more than the real coverage
    return { schemaVersion: 1, label: "coverage", message: `${Math.floor(pct)}%`, color };
}

function main() {
    const output = process.argv[2];
    const summary = JSON.parse(fs.readFileSync("coverage/coverage-summary.json", "utf8"));

    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, JSON.stringify(createBadge(summary)) + "\n");
}

if (require.main === module) { main(); }

module.exports = { createBadge };
