export interface IDialogs {
    /** Asks for the files to import; returns their paths. */
    chooseFilesToOpen(): Promise<string[]>;
    /** Asks for the destination of the export; returns its path,
     * or undefined when the user cancels the dialog. */
    chooseFileToSave(): Promise<string | undefined>;
    /** Asks a yes/no question; returns true when the user accepts. */
    confirm(message: string): boolean;
}
