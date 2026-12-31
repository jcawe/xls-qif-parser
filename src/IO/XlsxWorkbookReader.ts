import { read, WorkBook } from "xlsx";
import { IWorkbookReader } from "./IWorkbookReader";

export class XlsxWorkbookReader implements IWorkbookReader {
    public read(path: string): WorkBook {
        return read(path, { type: "file", cellDates: true });
    }
}
