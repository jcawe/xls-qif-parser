import { WorkBook } from "xlsx";

export interface IWorkbookReader {
    read(path: string): WorkBook;
}
