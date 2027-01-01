import { QifDetail, QifDetailType } from "../Models/QifDetail";
import { QifFile } from "../Models/QifFile";
import { QifLine } from "../Models/QifLine";

/** Finds the movements that cannot be exported because they lack a date or an amount. */
export class MovementValidator {
    private static readonly required = [QifDetailType.D, QifDetailType.T];

    public isMissing(detail: QifDetail): boolean {
        return MovementValidator.required.includes(detail.type) && !this.hasValue(detail);
    }

    public isIncomplete(line: QifLine): boolean {
        return MovementValidator.required.some((type) =>
            !line.details.some((detail) => detail.type === type && this.hasValue(detail)));
    }

    public countIncomplete(file: QifFile): number {
        return file.lines.filter((line) => this.isIncomplete(line)).length;
    }

    /** Returns a copy of the file without its incomplete movements. */
    public removeIncomplete(file: QifFile): QifFile {
        const result = new QifFile(file);
        result.lines = result.lines.filter((line) => !this.isIncomplete(line));

        return result;
    }

    private hasValue(detail: QifDetail): boolean {
        return detail.value !== null && detail.value !== undefined && detail.value.trim() !== "";
    }
}
