import { SheetRows } from "../src/IO/IWorkbookReader";
import { QifDetailType } from "../src/Models/QifDetail";
import { QifFile } from "../src/Models/QifFile";
import { QifLine } from "../src/Models/QifLine";
import { IXlsQifSchema } from "../src/Parsers/IXlsQifSchema";
import { SheetQifParser } from "../src/Parsers/SheetQifParser";
import { XlsQifParser } from "../src/Parsers/XlsQifParser";
import { QifSerializer } from "../src/Serializers/QifSerializer";

// Same column layout as the application: date, concept, amount
const schema: IXlsQifSchema = { 0: QifDetailType.D, 1: QifDetailType.P, 2: QifDetailType.T };

// A date cell as the reader returns it: the day written in the workbook, in UTC
const day = (y: number, m: number, d: number, h = 0, min = 0, s = 0) => new Date(Date.UTC(y, m - 1, d, h, min, s));
const parse = (rows: SheetRows) => new SheetQifParser(schema).parse(rows);
// Movements as they appear in the QIF file, without header and separator
const qif = (line: QifLine) => {
    const file = new QifFile();
    file.lines = [line];
    return new QifSerializer().serialize(file).replace(/^!Type:null\n|\^\n$/g, "");
};

describe("SheetQifParser", () => {
    it("maps the three columns and converts a text date", () => {
        const [line] = parse([["05/03/2022", "Salary", 1500.25]]);
        expect(qif(line)).toBe("D03/05/2022\nPSalary\nT1500.25\n");
    });

    it("keeps negative amounts", () => {
        expect(parse([["19/11/2022", "Purchase", -30]])[0].details[2].value).toBe("-30");
        expect(parse([["19/11/2022", "Purchase", -30.75]])[0].details[2].value).toBe("-30.75");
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
        const [line] = parse([[day(2022, 3, 5), "Purchase", -1]]);
        expect(line.details[0].value).toBe("03/05/2022");
    });

    it("keeps the day of a date cell with a time, at either end of the day", () => {
        const parser = new SheetQifParser(schema);
        expect(parser.createDetail(day(2022, 3, 5, 0, 0, 1), 0).value).toBe("03/05/2022");
        expect(parser.createDetail(day(2022, 3, 5, 23, 59, 59), 0).value).toBe("03/05/2022");
    });

    describe("in any time zone", () => {
        const original = process.env.TZ;
        afterEach(() => {
            if (original === undefined) { delete process.env.TZ; } else { process.env.TZ = original; }
        });

        ["Pacific/Auckland", "Pacific/Kiritimati", "Europe/Madrid", "UTC", "America/Los_Angeles", "Pacific/Pago_Pago"]
            .forEach((zone) => it(`gives the same date for a date cell and a text cell (${zone})`, () => {
                process.env.TZ = zone;
                const lines = parse([[day(2022, 3, 5), "A", 1], ["05/03/2022", "B", 2]]);
                expect(lines.map((l) => l.details[0].value)).toEqual(["03/05/2022", "03/05/2022"]);
            }));
    });

    it("leaves the value empty for a missing cell", () => {
        const [line] = parse([[undefined, null, 1], ["05/03/2022", "A", undefined]]);
        expect(qif(line)).toBe("D\nP\nT1\n");
    });

    it("keeps the three columns when the row is shorter than the schema", () => {
        expect(qif(parse([["05/03/2022"]])[0])).toBe("D03/05/2022\nP\nT\n");
    });

    it("keeps the three columns when a whole column is empty", () => {
        expect(qif(parse([["05/03/2022", "A"]])[0])).toBe("D03/05/2022\nPA\nT\n");
    });

    it("skips empty rows", () => {
        expect(parse([["01/01/2022", "A", 1], [], ["02/01/2022", "B", 2]])).toHaveLength(2);
    });

    it("ignores columns outside the schema", () => {
        expect(parse([["05/03/2022", "A", 1, "extra"]])[0].details).toHaveLength(3);
    });

    it("accepts a formatter for a column type without changing the parser", () => {
        const parser = new SheetQifParser(schema, { [QifDetailType.P]: (value) => String(value).toUpperCase() });
        expect(parser.parse([["x", "rent", 1]])[0].details[1].value).toBe("RENT");
    });

    it("skips a header row without warning", () => {
        const lines = parse([["Date", "Concept", "Amount"], ["05/03/2022", "Salary", 1500.25]]);
        expect(lines.map((l) => l.details[1].value)).toEqual(["Salary"]);
    });

    it("keeps a row with an invalid date and a numeric amount", () => {
        expect(parse([["soon", "X", 5]])).toHaveLength(1);
    });

    it("keeps a row whose amount is text that looks like a number", () => {
        expect(parse([["05/03/2022", "X", "1,5"]])).toHaveLength(1);
    });

    it("does not treat a schema without date or amount columns as a header", () => {
        const only = new SheetQifParser({ 1: QifDetailType.P });
        expect(only.parse([["a", "Concept"]])).toHaveLength(1);
    });

    it("returns no movements for an empty sheet", () => {
        expect(parse([])).toEqual([]);
    });

    it("returns no movements for a sheet with only empty rows", () => {
        expect(parse([[], [null, null, null], ["", "", ""]])).toEqual([]);
    });
});

describe("XlsQifParser", () => {
    const parser = new XlsQifParser(new SheetQifParser(schema));

    it("joins the movements of every sheet in order", () => {
        const file = parser.parse([[["01/01/2022", "A", 1]], [["02/01/2022", "B", 2]]]);
        expect(file.lines.map((l) => l.details[1].value)).toEqual(["A", "B"]);
    });

    it("returns no movements for a workbook without sheets", () => {
        expect(parser.parse([]).lines).toEqual([]);
    });

    it("skips an empty sheet and keeps reading the next ones", () => {
        const file = parser.parse([[], [["02/01/2022", "B", 2]]]);
        expect(file.lines.map((l) => l.details[1].value)).toEqual(["B"]);
    });
});
