import { ipcRenderer } from "electron";
import { MovementEditor } from "./Models/MovementEditor";
import { QifFile } from "./Models/QifFile";
import { MovementTableView } from "./Views/MovementTableView";

const tableElement = document.getElementById("table") as HTMLTableElement;
const btnReverseAllElement = document.getElementById("btnReverseAll");

let targetFile: QifFile;
let targetFilename: string;
let view: MovementTableView;

ipcRenderer.on("load", (e, text: string, file: QifFile) => {
    document.title = text;
    targetFile = file;
    targetFilename = text;
    view = new MovementTableView(tableElement, new MovementEditor(file));
    view.render();
});

ipcRenderer.on("close", () => {
    ipcRenderer.send("update:file", targetFile, targetFilename);
});

btnReverseAllElement.onclick = () => view && view.reverseAll();
