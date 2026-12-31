import { QifDetail } from "../Models/QifDetail";
import { QifFile } from "../Models/QifFile";
import { QifLine } from "../Models/QifLine";
import { ISerializer } from "./ISerializer";

export class QifSerializer implements ISerializer<QifFile> {
    public serialize(file: QifFile): string {
        const movements = file.lines.map((line) => this.serializeLine(line) + "^\n");

        return "!Type:" + file.type + "\n" + movements.join("");
    }

    private serializeLine(line: QifLine): string {
        return line.details.map((detail) => this.serializeDetail(detail) + "\n").join("");
    }

    private serializeDetail(detail: QifDetail): string {
        return detail.type + detail.value;
    }
}
