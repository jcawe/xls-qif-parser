import { QifFile } from "./QifFile";

/** Keeps the loaded files by name. It knows nothing about the DOM or Electron. */
export class LoadedFiles {
    private files: { [name: string]: QifFile } = {};

    public has(name: string): boolean {
        return Object.prototype.hasOwnProperty.call(this.files, name);
    }

    public get(name: string): QifFile {
        return this.files[name];
    }

    public set(name: string, file: QifFile): void {
        this.files[name] = file;
    }

    public remove(name: string): void {
        delete this.files[name];
    }

    public names(): string[] {
        return Object.keys(this.files);
    }

    public all(): QifFile[] {
        return this.names().map((name) => this.files[name]);
    }
}
