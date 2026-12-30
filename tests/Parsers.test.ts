import { utils, WorkSheet } from "xlsx";
import { QifDetailType } from "../src/Models/QifDetail";
import { IXlsQifSchema } from "../src/Parsers/IXlsQifSchema";
import { SheetQifParser } from "../src/Parsers/SheetQifParser";
import { XlsQifParser } from "../src/Parsers/XlsQifParser";

// Same column layout as the application: date, concept, amount
const schema: IXlsQifSchema = { 0: QifDetailType.D, 1: QifDetailType.P, 2: QifDetailType.T };

const sheet = (rows: any[][]): WorkSheet => utils.aoa_to_sheet(rows, { cellDates: true });
const parse = (rows: any[][]) => new SheetQifParser(schema).parse(sheet(rows));

describe("SheetQifParser", () => {
    it("maps the three columns and converts a text date", () => {
        const [line] = parse([["05/03/2022", "Salary", 1500.25]]);
        expect(line.toString()).toBe("D03/05/2022\nPSalary\nT1500.25\n");
    });

    it("keeps negative amounts", () => {
        expect(parse([["19/11/2022", "Purchase", -30]])[0].details[2].value).toBe("-30");
    });

    it("keeps a zero amount", () => {
        expect(parse([["19/11/2022", "Adjustment", 0]])[0].details[2].value).toBe("0");
    });

    it("preserves row order", () => {
        const lines = parse([["01/01/2022", "A", 1], ["02/01/2022", "B", 2]]);
        expect(lines.map((l) => l.details[1].value)).toEqual(["A", "B"]);
    });

    it("marks an impossible date as invalid", () => {
        expect(parse([["31/02/2022", "X", 1]])[0].details[0].value).toBe("Invalid date");
    });

    it("converts a real Excel date cell", () => {
        const [line] = parse([[new Date(2022, 2, 5), "Purchase", -1]]);
        expect(line.details[0].value).toBe("03/05/2022");
    });

    it("keeps the day of a date read slightly before midnight", () => {
        const cell = { t: "d" as const, v: new Date(2022, 2, 4, 23, 59, 16) };
        expect(new SheetQifParser(schema).createDetail(cell, 0).value).toBe("03/05/2022");
    });

    it("leaves the value empty for a missing cell", () => {
        const [line] = parse([[undefined, undefined, 1], ["05/03/2022", "A", undefined]]);
        expect(line.toString()).toBe("D\nP\nT1\n");
    });

    it("keeps the three columns when a whole column is empty", () => {
        expect(parse([["05/03/2022", "A"]])[0].toString()).toBe("D03/05/2022\nPA\nT\n");
    });

    it("skips empty rows", () => {
        expect(parse([["01/01/2022", "A", 1], [], ["02/01/2022", "B", 2]])).toHaveLength(2);
    });

    it("ignores columns outside the schema", () => {
        expect(parse([["05/03/2022", "A", 1, "extra"]])[0].details).toHaveLength(3);
    });

    it("returns no movements for an empty sheet", () => {
        expect(new SheetQifParser(schema).parse({})).toEqual([]);
    });
});

describe("XlsQifParser", () => {
    const parser = new XlsQifParser(new SheetQifParser(schema));

    it("joins the movements of every sheet in order", () => {
        const file = parser.parse({
            SheetNames: ["a", "b"],
            Sheets: { a: sheet([["01/01/2022", "A", 1]]), b: sheet([["02/01/2022", "B", 2]]) },
        });
        expect(file.lines.map((l) => l.details[1].value)).toEqual(["A", "B"]);
    });

    it("returns no movements for a workbook without sheets", () => {
        expect(parser.parse({ SheetNames: [], Sheets: {} }).lines).toEqual([]);
    });
});
