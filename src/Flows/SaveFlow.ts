import { LoadedFiles } from "../Models/LoadedFiles";
import { MovementValidator } from "../Validation/MovementValidator";
import { IDetailOpener } from "./IDetailOpener";
import { IDialogs } from "./IDialogs";
import { IFilesExporter } from "./IFileConverter";

/** Warns about incomplete movements, asks for a destination and saves the loaded files. */
export class SaveFlow {
    constructor(
        private dialogs: IDialogs,
        private exporter: IFilesExporter,
        private files: LoadedFiles,
        private validator: MovementValidator,
        private detail: IDetailOpener,
    ) { }

    public async run(): Promise<void> {
        if (!this.confirmIncomplete()) { return; }

        const filename = await this.dialogs.chooseFileToSave();
        if (!filename) { return; }

        const files = this.files.all().map((file) => this.validator.removeIncomplete(file));

        this.exporter.convertFiles(files, filename);
    }

    // Returns false when the user wants to correct the incomplete movements
    private confirmIncomplete(): boolean {
        const names = this.files.names();
        const count = names.reduce((sum, name) => sum + this.validator.countIncomplete(this.files.get(name)), 0);

        if (count === 0) { return true; }

        const skip = this.dialogs.confirm(
            `${count} movement(s) have no date or no amount.\n\n` +
            "OK: skip them and save the rest.\n" +
            "Cancel: go back and correct them in the detail view.");

        if (!skip) {
            this.detail.open(names.find((name) => this.validator.countIncomplete(this.files.get(name)) > 0));
        }

        return skip;
    }
}
