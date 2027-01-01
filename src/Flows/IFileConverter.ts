import { QifFile, QifFileType } from "../Models/QifFile";

export interface IFileImporter {
    import(path: string, fileType: QifFileType): QifFile;
}

export interface IFilesExporter {
    convertFiles(files: QifFile[], destPath: string): void;
}
