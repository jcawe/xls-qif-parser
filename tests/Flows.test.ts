import { ElectronDetailOpener } from "../src/Flows/ElectronDetailOpener";
import { ElectronDialogs } from "../src/Flows/ElectronDialogs";
import { ImportFlow } from "../src/Flows/ImportFlow";
import { SaveFlow } from "../src/Flows/SaveFlow";
import { LoadedFiles } from "../src/Models/LoadedFiles";
import { QifDetail, QifDetailType } from "../src/Models/QifDetail";
import { QifFile, QifFileType } from "../src/Models/QifFile";
import { QifLine } from "../src/Models/QifLine";
import { MovementValidator } from "../src/Validation/MovementValidator";

function fileWith(...rows: Array<[string, string]>): QifFile {
    const file = new QifFile();
    rows.forEach(([date, amount]) => {
        const line = new QifLine();
        line.details.push(new QifDetail({ type: QifDetailType.D, value: date }));
        line.details.push(new QifDetail({ type: QifDetailType.T, value: amount }));
        file.lines.push(line);
    });

    return file;
}

describe("LoadedFiles", () => {
    it("stores, finds and removes files by name", () => {
        const files = new LoadedFiles();
        const file = new QifFile();
        expect(files.has("a")).toBe(false);
        files.set("a", file);
        files.set("b", new QifFile());
        expect(files.has("a")).toBe(true);
        expect(files.get("a")).toBe(file);
        expect(files.names()).toEqual(["a", "b"]);
        expect(files.all()).toHaveLength(2);
        files.remove("a");
        expect(files.has("a")).toBe(false);
        expect(files.names()).toEqual(["b"]);
    });
});

describe("ImportFlow", () => {
    function setup(paths: string[]) {
        const files = new LoadedFiles();
        const view: any = { add: jest.fn(), updateSaveButton: jest.fn() };
        const importer = { import: jest.fn(async (_path: string, _type: QifFileType) => new QifFile()) };
        const dialogs: any = { chooseFilesToOpen: jest.fn(async () => paths) };

        return { dialogs, files, flow: new ImportFlow(dialogs, importer, files, view), importer, view };
    }

    it("imports the chosen files as bank files and lists them", async () => {
        const { flow, files, importer, view } = setup(["a.xlsx", "b.xlsx"]);
        await flow.run();
        expect(importer.import).toHaveBeenCalledWith("a.xlsx", QifFileType.Bank);
        expect(view.add).toHaveBeenCalledTimes(2);
        expect(files.names()).toEqual(["a.xlsx", "b.xlsx"]);
        expect(view.updateSaveButton).toHaveBeenCalled();
    });

    it("lists the files in the order they were chosen even if a later one is read faster", async () => {
        const { flow, importer, view } = setup(["slow.xlsx", "fast.xlsx"]);
        importer.import.mockImplementation((p: string) =>
            new Promise<QifFile>((resolve) => setTimeout(() => resolve(new QifFile()), p === "slow.xlsx" ? 20 : 0)));
        await flow.run();
        expect(view.add.mock.calls.map((c: string[]) => c[0])).toEqual(["slow.xlsx", "fast.xlsx"]);
    });

    it("does not list a file that cannot be read and reports the error", async () => {
        const { flow, importer, view, files } = setup(["bad.xlsx"]);
        importer.import.mockRejectedValue(new Error("corrupt"));
        await expect(flow.run()).rejects.toThrow("corrupt");
        expect(view.add).not.toHaveBeenCalled();
        expect(files.has("bad.xlsx")).toBe(false);
    });

    it("refreshes a file loaded again without listing it twice", async () => {
        const { flow, view, files } = setup(["a.xlsx"]);
        await flow.run();
        const first = files.get("a.xlsx");
        await flow.run();
        expect(view.add).toHaveBeenCalledTimes(1);
        expect(files.get("a.xlsx")).not.toBe(first);
    });
});

describe("SaveFlow", () => {
    function setup(confirmAnswer: boolean) {
        const files = new LoadedFiles();
        files.set("ok", fileWith(["01/01/2022", "5"]));
        files.set("bad", fileWith(["01/01/2022", "5"], ["", "7"]));
        const dialogs = {
            chooseFileToSave: jest.fn(async (): Promise<string | undefined> => "out.qif"),
            chooseFilesToOpen: jest.fn(),
            confirm: jest.fn(() => confirmAnswer),
        };
        const exporter = { convertFiles: jest.fn() };
        const detail = { open: jest.fn() };

        return { detail, dialogs, exporter, files, flow: new SaveFlow(dialogs, exporter, files, new MovementValidator(), detail) };
    }

    it("saves without asking when nothing is incomplete", async () => {
        const { flow, files, dialogs, exporter } = setup(true);
        files.set("bad", fileWith(["01/01/2022", "5"]));
        await flow.run();
        expect(dialogs.confirm).not.toHaveBeenCalled();
        expect(exporter.convertFiles).toHaveBeenCalledWith(expect.any(Array), "out.qif");
    });

    it("skips incomplete movements when the user accepts", async () => {
        const { flow, exporter, files } = setup(true);
        await flow.run();
        const saved: QifFile[] = exporter.convertFiles.mock.calls[0][0];
        expect(saved.map((f) => f.lines.length)).toEqual([1, 1]);
        expect(files.get("bad").lines).toHaveLength(2);
    });

    it("does not export when the save dialog is cancelled", async () => {
        const { flow, exporter, dialogs } = setup(true);
        dialogs.chooseFileToSave.mockResolvedValue(undefined);
        await flow.run();
        expect(exporter.convertFiles).not.toHaveBeenCalled();
    });

    it("opens the detail of the first incomplete file when the user declines", async () => {
        const { flow, exporter, detail, dialogs } = setup(false);
        await flow.run();
        expect(dialogs.confirm).toHaveBeenCalledWith(expect.stringContaining("1 movement(s)"));
        expect(detail.open).toHaveBeenCalledWith("bad");
        expect(exporter.convertFiles).not.toHaveBeenCalled();
    });
});

describe("ElectronDialogs", () => {
    it("asks the main process for the paths and delegates the confirmation", async () => {
        const ipc = {
            invoke: jest.fn(async (channel: string) =>
                channel === "dialog:open" ? { filePaths: ["a.xlsx"] } : { filePath: "out.qif" }),
        };
        const confirmFn = jest.fn(() => true);
        const dialogs = new ElectronDialogs(ipc, confirmFn);
        expect(await dialogs.chooseFilesToOpen()).toEqual(["a.xlsx"]);
        expect(await dialogs.chooseFileToSave()).toBe("out.qif");
        expect(dialogs.confirm("sure?")).toBe(true);
        expect(confirmFn).toHaveBeenCalledWith("sure?");
    });
});

describe("ElectronDialogs when saving is cancelled", () => {
    it.each([
        [{ canceled: true, filePath: "" }],
        [{ canceled: true, filePath: "out.qif" }],
        [{ canceled: false, filePath: "" }],
    ])("returns undefined for %j", async (response) => {
        const dialogs = new ElectronDialogs({ invoke: jest.fn(async () => response) }, jest.fn());
        expect(await dialogs.chooseFileToSave()).toBeUndefined();
    });
});

describe("ElectronDetailOpener", () => {
    it("sends a plain copy of the file", () => {
        const ipc = { send: jest.fn() };
        const files = new LoadedFiles();
        files.set("a", fileWith(["01/01/2022", "5"]));
        new ElectronDetailOpener(ipc, files).open("a");
        const sent = ipc.send.mock.calls[0];
        expect(sent[0]).toBe("window:detail");
        expect(sent[1]).toBe("a");
        expect(sent[2]).not.toBe(files.get("a"));
        expect(sent[2].lines).toHaveLength(1);
    });
});
