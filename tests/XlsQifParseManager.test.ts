import fs = require("fs");
import os = require("os");
import path = require("path");
import { FsFileWriter } from "../src/IO/FsFileWriter";
import { XlsxWorkbookReader } from "../src/IO/XlsxWorkbookReader";
import { XlsQifParseManager } from "../src/Managers/XlsQifParseManager";
import { QifDetailType } from "../src/Models/QifDetail";
import { QifFileType } from "../src/Models/QifFile";
import { SheetQifParser } from "../src/Parsers/SheetQifParser";
import { XlsQifParser } from "../src/Parsers/XlsQifParser";
import { QifSerializer } from "../src/Serializers/QifSerializer";
import { writeWorkbook } from "./helpers/workbookFile";

const manager = new XlsQifParseManager(
    new XlsQifParser(new SheetQifParser({ 0: QifDetailType.D, 1: QifDetailType.P, 2: QifDetailType.T })),
    new XlsxWorkbookReader(),
    new QifSerializer(),
    new FsFileWriter(),
);

describe("XlsQifParseManager", () => {
    let dir: string;
    let source: string;
    let write: jest.SpyInstance;

    beforeAll(async () => {
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "qif-"));
        source = path.join(dir, "movements.xlsx");
        await writeWorkbook(source, { s: [["05/03/2022", "Purchase", -10]] });
    });

    afterAll(() => fs.unlinkSync(source));

    beforeEach(() => {
        write = jest.spyOn(fs, "writeFile").mockImplementation((() => undefined) as any);
    });

    afterEach(() => write.mockRestore());

    const expected = "!Type:Bank\nD03/05/2022\nPPurchase\nT-10\n^\n";

    it("imports an xlsx file with the requested account type", async () => {
        expect(new QifSerializer().serialize(await manager.import(source, QifFileType.Bank))).toBe(expected);
    });

    it("converts from source to destination", async () => {
        await manager.convert(source, "out.qif", QifFileType.Bank);
        expect(write).toHaveBeenCalledWith("out.qif", expected, expect.any(Function));
    });

    it("writes an already imported file", async () => {
        manager.convertFile(await manager.import(source, QifFileType.Bank), "out.qif");
        expect(write).toHaveBeenCalledWith("out.qif", expected, expect.any(Function));
    });

    it("merges several files under a single header", async () => {
        const file = await manager.import(source, QifFileType.Bank);
        manager.convertFiles([file, file], "out.qif");
        const movement = "D03/05/2022\nPPurchase\nT-10\n^\n";
        expect(write.mock.calls[0][1]).toBe("!Type:Bank\n" + movement + movement);
    });

    it("throws the message when writing fails", async () => {
        manager.convertFile(await manager.import(source, QifFileType.Bank), "out.qif");
        const callback = write.mock.calls[0][2];
        expect(() => callback({ message: "disk full" })).toThrow("disk full");
    });

    it("rejects when the workbook cannot be read", async () => {
        await expect(manager.import(path.join(dir, "missing.xlsx"), QifFileType.Bank)).rejects.toBeDefined();
    });
});
