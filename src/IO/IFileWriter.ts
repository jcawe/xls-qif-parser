export interface IFileWriter {
    write(path: string, content: string): void;
}
