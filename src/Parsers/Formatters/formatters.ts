import * as moment from "moment";
import { CellObject } from "xlsx";
import { QifDetailType } from "../../Models/QifDetail";

export type CellFormatter = (value: CellObject["v"]) => string;

export type CellFormatters = Partial<Record<QifDetailType, CellFormatter>>;

export const formatText: CellFormatter = (value) => value.toString();

// Date cells already hold a Date; text cells are expected as DD/MM/YYYY
export const formatDate: CellFormatter = (value) => {
    const date = value instanceof Date
        ? moment(value).add(12, "hours") // margin for timezone offsets
        : moment(String(value), "DD/MM/YYYY");

    return date.format("MM/DD/YYYY");
};

// Column types without an entry are copied as text
export const defaultFormatters: CellFormatters = {
    [QifDetailType.D]: formatDate,
};
