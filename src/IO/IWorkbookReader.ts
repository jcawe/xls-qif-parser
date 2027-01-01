/** A cell as the application sees it, independent of the spreadsheet library. */
export type CellValue = string | number | boolean | Date | null | undefined;

/** The rows of one sheet. Rows can be shorter than the others when trailing cells are empty. */
export type SheetRows = CellValue[][];

/** Every sheet of a workbook, in the order they appear in the file. */
export type Workbook = SheetRows[];

export interface IWorkbookReader {
    read(path: string): Promise<Workbook>;
}
