import { IDialogs } from "./IDialogs";

interface IIpcInvoker {
    invoke(channel: string, ...args: any[]): Promise<any>;
}

export class ElectronDialogs implements IDialogs {
    constructor(private ipc: IIpcInvoker, private confirmFn: (message: string) => boolean) { }

    public async chooseFilesToOpen(): Promise<string[]> {
        const { filePaths } = await this.ipc.invoke("dialog:open", {
            filters: [{ name: "Excel (xlsx)", extensions: ["xlsx"] }],
            properties: ["multiSelections"],
        });

        return filePaths;
    }

    public async chooseFileToSave(): Promise<string | undefined> {
        const { canceled, filePath } = await this.ipc.invoke("dialog:save", {
            filters: [{ name: "Qif format", extensions: ["qif"] }],
        });

        return canceled || !filePath ? undefined : filePath;
    }

    public confirm(message: string): boolean {
        return this.confirmFn(message);
    }
}
