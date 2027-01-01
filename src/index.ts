import { ipcRenderer } from "electron";
import { ElectronDetailOpener } from "./Flows/ElectronDetailOpener";
import { ElectronDialogs } from "./Flows/ElectronDialogs";
import { ImportFlow } from "./Flows/ImportFlow";
import { SaveFlow } from "./Flows/SaveFlow";
import { FsFileWriter } from "./IO/FsFileWriter";
import { XlsxWorkbookReader } from "./IO/XlsxWorkbookReader";
import { XlsQifParseManager } from "./Managers/XlsQifParseManager";
import { LoadedFiles } from "./Models/LoadedFiles";
import { QifDetailType } from "./Models/QifDetail";
import { QifFile } from "./Models/QifFile";
import { IXlsQifSchema } from "./Parsers/IXlsQifSchema";
import { SheetQifParser } from "./Parsers/SheetQifParser";
import { XlsQifParser } from "./Parsers/XlsQifParser";
import { QifSerializer } from "./Serializers/QifSerializer";
import { MovementValidator } from "./Validation/MovementValidator";
import { FileListView } from "./Views/FileListView";

const schema: IXlsQifSchema = {};
schema[0] = QifDetailType.D;
schema[1] = QifDetailType.P;
schema[2] = QifDetailType.T;

const manager = new XlsQifParseManager(
    new XlsQifParser(new SheetQifParser(schema)),
    new XlsxWorkbookReader(),
    new QifSerializer(),
    new FsFileWriter(),
);

const files = new LoadedFiles();
const detail = new ElectronDetailOpener(ipcRenderer, files);
const dialogs = new ElectronDialogs(ipcRenderer, (message) => confirm(message));
const view = new FileListView(
    document.getElementById("fileList"),
    document.getElementById("btnSave"),
    (name) => detail.open(name),
    (name) => files.remove(name),
);
const importFlow = new ImportFlow(dialogs, manager, files, view);
const saveFlow = new SaveFlow(dialogs, manager, files, new MovementValidator(), detail);

document.getElementById("btnAdd").onclick = () => importFlow.run();
document.getElementById("btnClear").onclick = () => view.clear();
document.getElementById("btnSave").onclick = () => saveFlow.run();

ipcRenderer.on("update:file", (e, file: QifFile, filename: string) => {
    files.set(filename, new QifFile(file));
});
