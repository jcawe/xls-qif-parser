import { MovementEditor } from "../src/Models/MovementEditor";
import { QifDetailType } from "../src/Models/QifDetail";
import { QifFile } from "../src/Models/QifFile";

function createFile(...amounts: string[]): QifFile {
    return new QifFile({
        type: null,
        lines: amounts.map((value) => ({
            details: [
                { type: QifDetailType.D, value: "01/01/2020" },
                { type: QifDetailType.T, value },
            ],
        })),
    } as QifFile);
}

describe("MovementEditor", () => {
    it("exposes the lines of the file", () => {
        const file = createFile("1", "2");
        expect(new MovementEditor(file).lines).toBe(file.lines);
    });

    it("edits an existing value", () => {
        const file = createFile("1");
        const editor = new MovementEditor(file);
        editor.setValue(file.lines[0], QifDetailType.T, "5");
        expect(editor.getDetail(file.lines[0], QifDetailType.T).value).toBe("5");
    });

    it("adds a detail that the line does not have", () => {
        const file = createFile("1");
        const editor = new MovementEditor(file);
        editor.setValue(file.lines[0], QifDetailType.P, "shop");
        expect(file.lines[0].details).toHaveLength(3);
        expect(editor.getDetail(file.lines[0], QifDetailType.P).value).toBe("shop");
    });

    it("tells negative amounts apart", () => {
        const file = createFile("-1", "1", "");
        const editor = new MovementEditor(file);
        expect(file.lines.map((line) => editor.isNegative(line))).toEqual([true, false, false]);
    });

    it("is not negative without an amount", () => {
        const editor = new MovementEditor(createFile());
        expect(editor.isNegative({ details: [] } as any)).toBe(false);
    });

    it("reverses the sign of an amount", () => {
        const file = createFile("-1.5");
        const editor = new MovementEditor(file);
        expect(editor.reverseAmount(file.lines[0])).toBe(true);
        expect(editor.getDetail(file.lines[0], QifDetailType.T).value).toBe("1.5");
    });

    it("does not reverse an empty or missing amount", () => {
        const file = createFile("");
        const editor = new MovementEditor(file);
        expect(editor.reverseAmount(file.lines[0])).toBe(false);
        expect(editor.reverseAmount({ details: [] } as any)).toBe(false);
    });

    it("reverses every amount and reports the changed lines", () => {
        const file = createFile("1", "", "-2");
        const changed = new MovementEditor(file).reverseAll();
        expect(changed).toEqual([file.lines[0], file.lines[2]]);
        expect(file.lines.map((line) => line.details[1].value)).toEqual(["-1", "", "2"]);
    });
});
