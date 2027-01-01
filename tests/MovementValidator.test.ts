import { QifDetail, QifDetailType } from "../src/Models/QifDetail";
import { QifFile } from "../src/Models/QifFile";
import { QifLine } from "../src/Models/QifLine";
import { MovementValidator } from "../src/Validation/MovementValidator";

function detail(type: QifDetailType, value: string | null): QifDetail {
    const d = new QifDetail();
    d.type = type;
    d.value = value;

    return d;
}

function line(date: string | null, concept: string, amount: string | null): QifLine {
    const l = new QifLine();
    l.details = [detail(QifDetailType.D, date), detail(QifDetailType.P, concept), detail(QifDetailType.T, amount)];

    return l;
}

describe("MovementValidator", () => {
    const validator = new MovementValidator();

    it("accepts a movement with date and amount", () => {
        expect(validator.isIncomplete(line("01/01/2022", "Shop", "-10"))).toBe(false);
    });

    it("accepts an amount of zero", () => {
        expect(validator.isIncomplete(line("01/01/2022", "Shop", "0"))).toBe(false);
    });

    it("detects a missing date", () => {
        expect(validator.isIncomplete(line("", "Shop", "-10"))).toBe(true);
    });

    it("detects a missing amount", () => {
        expect(validator.isIncomplete(line("01/01/2022", "Shop", ""))).toBe(true);
    });

    it("treats blank and null values as missing", () => {
        expect(validator.isIncomplete(line("  ", "Shop", "-10"))).toBe(true);
        expect(validator.isIncomplete(line("01/01/2022", "Shop", null))).toBe(true);
    });

    it("detects a movement without the date or amount field", () => {
        const l = new QifLine();
        l.details = [detail(QifDetailType.P, "Shop")];
        expect(validator.isIncomplete(l)).toBe(true);
    });

    it("does not require the concept", () => {
        expect(validator.isIncomplete(line("01/01/2022", "", "-10"))).toBe(false);
        expect(validator.isMissing(detail(QifDetailType.P, ""))).toBe(false);
    });

    it("flags only empty date and amount details", () => {
        expect(validator.isMissing(detail(QifDetailType.D, ""))).toBe(true);
        expect(validator.isMissing(detail(QifDetailType.T, ""))).toBe(true);
        expect(validator.isMissing(detail(QifDetailType.T, "5"))).toBe(false);
        expect(validator.isMissing(detail(QifDetailType.D, undefined as any))).toBe(true);
    });

    it("counts the incomplete movements of a file", () => {
        const file = new QifFile();
        file.lines = [line("", "a", "1"), line("01/01/2022", "b", ""), line("01/01/2022", "c", "3")];
        expect(validator.countIncomplete(file)).toBe(2);
    });

    it("removes incomplete movements without changing the original file", () => {
        const file = new QifFile();
        file.lines = [line("", "a", "1"), line("01/01/2022", "c", "3")];

        const result = validator.removeIncomplete(file);

        expect(result.lines).toHaveLength(1);
        expect(result.lines[0].details[1].value).toBe("c");
        expect(file.lines).toHaveLength(2);
    });
});
