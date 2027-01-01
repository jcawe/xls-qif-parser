import readXlsxFile from "read-excel-file/node";
import { IWorkbookReader, Workbook } from "./IWorkbookReader";

/** Reads every sheet of an xlsx file. Date cells come as Date objects in UTC (midnight for plain dates). */
export class XlsxWorkbookReader implements IWorkbookReader {
    public async read(path: string): Promise<Workbook> {
        const sheets = await readXlsxFile(path);

        return sheets.map((sheet) => sheet.data);
    }
}
