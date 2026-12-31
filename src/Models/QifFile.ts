import { QifLine } from "./QifLine";

export enum QifFileType { Cash = "Cash", Bank = "Bank", CreditCard = "CreditCard" }

export class QifFile {
    public type: QifFileType;
    public lines: QifLine[] = [];

    public constructor(file?: QifFile) {
        this.type = file ? file.type : null;

        if (file && file.lines) {
            file.lines.forEach((line) => {
                const newLine = new QifLine(line);
                this.lines.push(newLine);
            });
        }
    }
}
