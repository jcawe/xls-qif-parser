import { ipcRenderer } from "electron";
import { FsFileWriter } from "./IO/FsFileWriter";
import { XlsxWorkbookReader } from "./IO/XlsxWorkbookReader";
import { XlsQifParseManager } from "./Managers/XlsQifParseManager";
import { QifDetailType } from "./Models/QifDetail";
import { QifFile, QifFileType } from "./Models/QifFile";
import { IXlsQifSchema } from "./Parsers/IXlsQifSchema";
import { SheetQifParser } from "./Parsers/SheetQifParser";
import { XlsQifParser } from "./Parsers/XlsQifParser";
import { QifSerializer } from "./Serializers/QifSerializer";
import { MovementValidator } from "./Validation/MovementValidator";

const fileListElement = document.getElementById("fileList");
const btnAddElement = document.getElementById("btnAdd");
const btnClearElement = document.getElementById("btnClear");
const btnSaveElement = document.getElementById("btnSave");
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

const validator = new MovementValidator();

btnAddElement.onclick = addNewFile;
btnClearElement.onclick = removeAllListItems;
btnSaveElement.onclick = save;

const fileList: { [id: string]: QifFile; } = {};

function checkSave() {
    if (fileListElement.firstChild) {
        btnSaveElement.classList.remove("disabled");
        btnSaveElement.classList.add("pulse");
    } else {
        btnSaveElement.classList.add("disabled");
        btnSaveElement.classList.remove("pulse");
    }
}

function openDetail(filename: string) {
    // IPC cannot clone the model methods, so only plain data is sent
    ipcRenderer.send("window:detail", filename, JSON.parse(JSON.stringify(fileList[filename])));
}

// Warns about movements without date or amount; returns false when the user wants to correct them
function confirmIncomplete(): boolean {
    const names = Object.keys(fileList);
    const count = names.reduce((sum, name) => sum + validator.countIncomplete(fileList[name]), 0);

    if (count === 0) { return true; }

    const skip = confirm(
        `${count} movement(s) have no date or no amount.\n\n` +
        "OK: skip them and save the rest.\n" +
        "Cancel: go back and correct them in the detail view.");

    if (!skip) {
        openDetail(names.find((name) => validator.countIncomplete(fileList[name]) > 0));
    }

    return skip;
}

async function save() {
    if (!confirmIncomplete()) { return; }

    const { filePath: filename } = await ipcRenderer.invoke(
        "dialog:save",
        {
            filters: [{ name: "Qif format", extensions: ["qif"] }],

        }
    );

    const files: QifFile[] = [];

    for (const id in fileList) {
        if (fileList.hasOwnProperty(id)) {
            files.push(validator.removeIncomplete(fileList[id]));
        }
    }

    manager.convertFiles(files, filename);
}

async function addNewFile() {
    const { filePaths } = await ipcRenderer.invoke(
        "dialog:open",
        {
            filters: [{ name: "Excel (xlsx)", extensions: ["xlsx"] }],
            properties: ["multiSelections"],
        }
    );

    importFiles(filePaths);
}

function importFiles(filePaths: string[]) {
    filePaths.forEach((filePath) => {
        const file = manager.import(filePath, QifFileType.Bank);
        importFile(filePath, file);
    });
    checkSave();
}

function importFile(filename: string, file: QifFile) {
    // Loading a file again refreshes its data without listing it twice
    if (!fileList[filename]) {
        fileListElement.appendChild(createNewListItemElement(filename, file));
    }
    fileList[filename] = file;
}

function removeListItem(item: HTMLElement) {
    delete fileList[item.dataset.filename];
    fileListElement.removeChild(item);
    checkSave();
}

function removeAllListItems() {
    while (fileListElement.firstChild) {
        removeListItem(fileListElement.firstChild as HTMLElement);
    }
}

function createNewListItemElement(text: string, file: QifFile): HTMLElement {
    const linkElement = document.createElement("a");
    const listItemElement = document.createElement("li");
    const removeBtnElement = createRemoveButton(listItemElement);

    linkElement.textContent = text;
    linkElement.onclick = () => openDetail(text);
    linkElement.href = "#!";
    listItemElement.dataset.filename = text;
    listItemElement.appendChild(removeBtnElement);
    listItemElement.appendChild(linkElement);
    listItemElement.classList.add("collection-item");

    return listItemElement;
}

function createRemoveButton(listItemElement: HTMLElement): HTMLElement {
    const removeBtnElement = document.createElement("a");
    const removeIcon = document.createElement("i");

    removeIcon.classList.add("material-icons");
    removeIcon.classList.add("small");
    removeIcon.innerHTML = "delete";
    removeBtnElement.onclick = () => removeListItem(listItemElement);
    removeBtnElement.classList.add("btn-floating");
    removeBtnElement.classList.add("btn-small");
    removeBtnElement.style.marginRight = "10px";
    removeBtnElement.appendChild(removeIcon);

    return removeBtnElement;
}

ipcRenderer.on("update:file", (e, file: QifFile, filename: string) => {
    fileList[filename] = new QifFile(file);
});
