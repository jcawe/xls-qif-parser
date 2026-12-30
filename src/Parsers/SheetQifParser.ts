import * as moment from "moment";
import { CellObject, utils, WorkSheet } from "xlsx";
import { QifDetail, QifDetailType } from "../Models/QifDetail";
import { QifLine } from "../Models/QifLine";
import { IParser } from "./IParser";
import { IXlsQifSchema } from "./IXlsQifSchema";

export class SheetQifParser implements IParser<WorkSheet, QifLine[]> {
    public schema: IXlsQifSchema;

    constructor(schema: IXlsQifSchema) {
        this.schema = schema;
    }

    public parse(data: WorkSheet): QifLine[] {
        const lines: QifLine[] = [];
        const ref = utils.decode_range(data["!ref"]);

        for (let row = ref.s.r; row <= ref.e.r; row++) {
            const line = new QifLine();
            for (let col = ref.s.c; col <= ref.e.c; col++) {
                const cellAddress: string = utils.encode_cell({ c: col, r: row });
                const cell: CellObject = data[cellAddress];
                const detail = this.createDetail(cell, col);
                line.details.push(detail);
            }
            lines.push(line);
        }

        return lines;
    }

    public createDetail(cell: CellObject, col: number): QifDetail {
        const detail = new QifDetail();
        detail.type = this.schema[col];

        if (this.schema[col] === QifDetailType.D) {
            // Date cells already hold a Date; text cells are expected as DD/MM/YYYY
            const date = cell.v instanceof Date
                ? moment(cell.v).add(12, "hours") // margin for timezone offsets
                : moment(String(cell.v), "DD/MM/YYYY");
            detail.value = date.format("MM/DD/YYYY");
        } else { detail.value = cell.v.toString(); }

        return detail;
    }
}
