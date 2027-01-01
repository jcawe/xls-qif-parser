import { QifDetail, QifDetailType } from "./QifDetail";
import { QifFile } from "./QifFile";
import { QifLine } from "./QifLine";

/** Edits the movements of a file. It knows nothing about the view that shows them. */
export class MovementEditor {
    constructor(private file: QifFile) { }

    public get lines(): QifLine[] {
        return this.file.lines;
    }

    public getDetail(line: QifLine, type: QifDetailType): QifDetail {
        return line.details.find((detail) => detail.type === type);
    }

    public setValue(line: QifLine, type: QifDetailType, value: string): QifDetail {
        let detail = this.getDetail(line, type);
        if (!detail) {
            detail = new QifDetail();
            detail.type = type;
            line.details.push(detail);
        }
        detail.value = value;

        return detail;
    }

    public isNegative(line: QifLine): boolean {
        const amount = this.getDetail(line, QifDetailType.T);

        return !!amount && (+amount.value) < 0;
    }

    /** Reverses the sign of the amount. Returns false when there is nothing to reverse. */
    public reverseAmount(line: QifLine): boolean {
        const amount = this.getDetail(line, QifDetailType.T);
        if (!amount || !amount.value) { return false; }
        amount.value = (-amount.value).toString();

        return true;
    }

    /** Reverses every amount and returns the lines that changed. */
    public reverseAll(): QifLine[] {
        return this.file.lines.filter((line) => this.reverseAmount(line));
    }
}
