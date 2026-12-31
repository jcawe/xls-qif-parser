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

        if (!data["!ref"]) { return lines; }

        const ref = utils.decode_range(data["!ref"]);
        const columns = Object.keys(this.schema).map(Number);

        for (let row = ref.s.r; row <= ref.e.r; row++) {
            const cells: CellObject[] = columns.map((col) => data[utils.encode_cell({ c: col, r: row })]);

            if (cells.every((cell) => this.isEmpty(cell))) { continue; }

            const line = new QifLine();
            line.details = columns.map((col, i) => this.createDetail(cells[i], col));
            lines.push(line);
        }

        return lines;
    }

    public createDetail(cell: CellObject, col: number): QifDetail {
        const detail = new QifDetail();
        detail.type = this.schema[col];

        if (this.isEmpty(cell)) {
            detail.value = "";
        } else if (this.schema[col] === QifDetailType.D) {
            // Date cells already hold a Date; text cells are expected as DD/MM/YYYY
            const date = cell.v instanceof Date
                ? moment(cell.v).add(12, "hours") // margin for timezone offsets
                : moment(String(cell.v), "DD/MM/YYYY");
            detail.value = date.format("MM/DD/YYYY");
        } else { detail.value = cell.v.toString(); }

        return detail;
    }

    private isEmpty(cell: CellObject): boolean {
        return !cell || cell.v === undefined || cell.v === null || cell.v === "";
    }
}
