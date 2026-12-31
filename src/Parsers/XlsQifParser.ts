import { WorkBook, WorkSheet } from "xlsx";
import { QifFile } from "../Models/QifFile";
import { QifLine } from "../Models/QifLine";
import { IParser } from "./IParser";

export class XlsQifParser implements IParser<WorkBook, QifFile> {
    public sheetParser: IParser<WorkSheet, QifLine[]>;
    constructor(sheetParser: IParser<WorkSheet, QifLine[]>) {
        this.sheetParser = sheetParser;
    }

    public parse(data: WorkBook): QifFile {
        const file = new QifFile();
        data.SheetNames.forEach((sheetName) => {
            this.sheetParser.parse(data.Sheets[sheetName]).forEach((qifLine) => {
                file.lines.push(qifLine);
            });
        });

        return file;
    }
}
