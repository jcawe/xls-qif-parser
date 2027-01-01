import { LoadedFiles } from "../Models/LoadedFiles";
import { IDetailOpener } from "./IDetailOpener";

interface IIpcSender {
    send(channel: string, ...args: any[]): void;
}

export class ElectronDetailOpener implements IDetailOpener {
    constructor(private ipc: IIpcSender, private files: LoadedFiles) { }

    public open(name: string): void {
        // IPC cannot clone the model methods, so only plain data is sent
        this.ipc.send("window:detail", name, JSON.parse(JSON.stringify(this.files.get(name))));
    }
}
