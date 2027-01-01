import { SheetRows, Workbook } from "../IO/IWorkbookReader";
import { QifFile } from "../Models/QifFile";
import { QifLine } from "../Models/QifLine";
import { IParser } from "./IParser";

export class XlsQifParser implements IParser<Workbook, QifFile> {
    public sheetParser: IParser<SheetRows, QifLine[]>;
    constructor(sheetParser: IParser<SheetRows, QifLine[]>) {
        this.sheetParser = sheetParser;
    }

    public parse(data: Workbook): QifFile {
        const file = new QifFile();
        data.forEach((sheet) => {
            this.sheetParser.parse(sheet).forEach((qifLine) => {
                file.lines.push(qifLine);
            });
        });

        return file;
    }
}
