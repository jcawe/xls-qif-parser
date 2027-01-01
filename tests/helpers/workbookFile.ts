import fs = require("fs");
import writeXlsxFile from "write-excel-file/universal";

type Cell = string | number | boolean | Date | null | undefined;

// Dates are written as real date cells (not as text), shown as DD/MM/YYYY like in the user's workbooks
const toCell = (cell: Cell): any =>
    cell instanceof Date ? { format: "dd/mm/yyyy", type: Date, value: cell } : cell;

/** Writes an xlsx file with one sheet per entry, in order. Used to build test fixtures. */
export async function writeWorkbook(path: string, sheets: { [name: string]: Cell[][] }): Promise<void> {
    const data = Object.keys(sheets).map((sheet) => ({
        data: sheets[sheet].map((row) => row.map(toCell)),
        sheet,
    }));

    const blob = await writeXlsxFile(data as any).toBlob();
    fs.writeFileSync(path, Buffer.from(await blob.arrayBuffer()));
}
