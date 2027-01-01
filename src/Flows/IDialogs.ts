export interface IDialogs {
    /** Asks for the files to import; returns their paths. */
    chooseFilesToOpen(): Promise<string[]>;
    /** Asks for the destination of the export; returns its path. */
    chooseFileToSave(): Promise<string>;
    /** Asks a yes/no question; returns true when the user accepts. */
    confirm(message: string): boolean;
}
