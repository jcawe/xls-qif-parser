import fs = require("fs");
import os = require("os");
import path = require("path");
import { XlsxWorkbookReader } from "../src/IO/XlsxWorkbookReader";
import { QifDetailType } from "../src/Models/QifDetail";
import { SheetQifParser } from "../src/Parsers/SheetQifParser";
import { XlsQifParser } from "../src/Parsers/XlsQifParser";
import { writeWorkbook } from "./helpers/workbookFile";

const reader = new XlsxWorkbookReader();
const parser = new XlsQifParser(new SheetQifParser({ 0: QifDetailType.D, 1: QifDetailType.P, 2: QifDetailType.T }));

describe("XlsxWorkbookReader with real files", () => {
    let dir: string;
    let counter = 0;
    const original = process.env.TZ;

    // Writes a workbook and returns the movements parsed from it as [date, concept, amount]
    async function movements(sheets: Parameters<typeof writeWorkbook>[1]): Promise<string[][]> {
        const file = path.join(dir, `book${counter++}.xlsx`);
        await writeWorkbook(file, sheets);
        const lines = parser.parse(await reader.read(file)).lines;

        return lines.map((line) => line.details.map((detail) => detail.value));
    }

    beforeAll(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), "qif-reader-")); });

    afterAll(() => fs.rmSync(dir, { force: true, recursive: true }));

    afterEach(() => {
        if (original === undefined) { delete process.env.TZ; } else { process.env.TZ = original; }
    });

    it("reads every sheet in order", async () => {
        expect(await movements({
            a: [["01/01/2022", "A", 1]],
            b: [["02/01/2022", "B", 2]],
            c: [["03/01/2022", "C", 3]],
        })).toEqual([["01/01/2022", "A", "1"], ["01/02/2022", "B", "2"], ["01/03/2022", "C", "3"]]);
    });

    it("reads negative amounts", async () => {
        expect((await movements({ s: [["05/03/2022", "Purchase", -10.5]] }))[0][2]).toBe("-10.5");
    });

    ["Pacific/Auckland", "Pacific/Kiritimati", "Europe/Madrid", "UTC", "America/Los_Angeles", "Pacific/Pago_Pago"]
        .forEach((zone) => it(`reads date cells and text dates as the same day (${zone})`, async () => {
            process.env.TZ = zone;
            expect(await movements({
                s: [[new Date(Date.UTC(2022, 2, 5)), "Cell", 1], ["05/03/2022", "Text", 2]],
            })).toEqual([["03/05/2022", "Cell", "1"], ["03/05/2022", "Text", "2"]]);
        }));

    it("reads the last day of the year and a leap day as written", async () => {
        expect(await movements({
            s: [[new Date(Date.UTC(2022, 11, 31)), "A", 1], [new Date(Date.UTC(2024, 1, 29)), "B", 2]],
        })).toEqual([["12/31/2022", "A", "1"], ["02/29/2024", "B", "2"]]);
    });

    it("keeps the columns of a row with empty cells", async () => {
        expect(await movements({ s: [[null, "No date", 5], ["05/03/2022", "No amount", null]] }))
            .toEqual([["", "No date", "5"], ["03/05/2022", "No amount", ""]]);
    });

    it("skips blank rows", async () => {
        expect(await movements({ s: [["01/01/2022", "A", 1], [null, null, null], ["02/01/2022", "B", 2]] }))
            .toHaveLength(2);
    });

    it("reads an empty sheet as no movements and keeps the other sheets", async () => {
        expect(await movements({ empty: [], full: [["01/01/2022", "A", 1]] }))
            .toEqual([["01/01/2022", "A", "1"]]);
    });

    it("reads a workbook whose sheets are all empty as no movements", async () => {
        expect(await movements({ one: [], two: [] })).toEqual([]);
    });
});
