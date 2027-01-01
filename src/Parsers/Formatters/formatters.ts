import * as moment from "moment";
import { CellValue } from "../../IO/IWorkbookReader";
import { QifDetailType } from "../../Models/QifDetail";

export type CellFormatter = (value: CellValue) => string;

export type CellFormatters = Partial<Record<QifDetailType, CellFormatter>>;

export const formatText: CellFormatter = (value) => value.toString();

// Date cells hold a Date in UTC, so the UTC fields are the day written in the workbook
// whatever the time zone of the computer. Text cells are expected as DD/MM/YYYY.
export const formatDate: CellFormatter = (value) => {
    const date = value instanceof Date
        ? moment.utc(value)
        : moment(String(value), "DD/MM/YYYY");

    return date.format("MM/DD/YYYY");
};

// Column types without an entry are copied as text
export const defaultFormatters: CellFormatters = {
    [QifDetailType.D]: formatDate,
};
