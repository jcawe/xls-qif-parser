import { CellValue, SheetRows } from "../IO/IWorkbookReader";
import { QifDetail } from "../Models/QifDetail";
import { QifLine } from "../Models/QifLine";
import { CellFormatters, defaultFormatters, formatText } from "./Formatters/formatters";
import { IParser } from "./IParser";
import { IXlsQifSchema } from "./IXlsQifSchema";

export class SheetQifParser implements IParser<SheetRows, QifLine[]> {
    public schema: IXlsQifSchema;

    constructor(schema: IXlsQifSchema, private formatters: CellFormatters = defaultFormatters) {
        this.schema = schema;
    }

    public parse(data: SheetRows): QifLine[] {
        const lines: QifLine[] = [];
        const columns = Object.keys(this.schema).map(Number);

        for (const row of data) {
            const cells = columns.map((col) => row[col]);

            if (cells.every((cell) => this.isEmpty(cell))) { continue; }

            const line = new QifLine();
            line.details = columns.map((col, i) => this.createDetail(cells[i], col));
            lines.push(line);
        }

        return lines;
    }

    public createDetail(cell: CellValue, col: number): QifDetail {
        const detail = new QifDetail();
        detail.type = this.schema[col];

        const format = this.formatters[detail.type] || formatText;
        detail.value = this.isEmpty(cell) ? "" : format(cell);

        return detail;
    }

    private isEmpty(cell: CellValue): boolean {
        return cell === undefined || cell === null || cell === "";
    }
}
