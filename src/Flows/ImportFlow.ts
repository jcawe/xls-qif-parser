import { LoadedFiles } from "../Models/LoadedFiles";
import { QifFileType } from "../Models/QifFile";
import { FileListView } from "../Views/FileListView";
import { IDialogs } from "./IDialogs";
import { IFileImporter } from "./IFileConverter";

/** Asks for spreadsheets, imports them and shows them in the list. */
export class ImportFlow {
    constructor(
        private dialogs: IDialogs,
        private importer: IFileImporter,
        private files: LoadedFiles,
        private view: FileListView,
    ) { }

    public async run(): Promise<void> {
        await this.importAll(await this.dialogs.chooseFilesToOpen());
    }

    public async importAll(filePaths: string[]): Promise<void> {
        // Files are read one after another so they are listed in the order they were chosen
        for (const filePath of filePaths) {
            const file = await this.importer.import(filePath, QifFileType.Bank);
            // Loading a file again refreshes its data without listing it twice
            if (!this.files.has(filePath)) {
                this.view.add(filePath);
            }
            this.files.set(filePath, file);
        }
        this.view.updateSaveButton();
    }
}
