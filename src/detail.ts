import { ipcRenderer } from "electron";
import { QifDetail } from "./Models/QifDetail";
import { QifFile } from "./Models/QifFile";
import { MovementValidator } from "./Validation/MovementValidator";

const tableElement = document.getElementById("table") as HTMLTableElement;
const btnReverseAllElement = document.getElementById("btnReverseAll") as HTMLTableElement;

btnReverseAllElement.onclick = changeWholeFile;

const validator = new MovementValidator();

let targetFile: QifFile;
let targetFilename: string;

ipcRenderer.on("load", (e, text: string, file: QifFile) => {
    document.title = text;
    targetFile = file;
    targetFilename = text;

    targetFile.lines.forEach((line) => {
        const row = tableElement.insertRow();
        line.details.forEach((detail) => {
            const cell = row.insertCell();
            cell.textContent = detail.value;
            cell.contentEditable = "true";
            changeRowColor(cell, row);
            markMissing(cell, detail);
            cell.onchange = () => {
                detail.value = cell.textContent;
                changeRowColor(cell, row);
                markMissing(cell, detail);
            };
            cell.oninput = () => cell.onchange(null);
        });
        row.insertCell().appendChild(createButton(row));
    });
});

// Highlights the cells of a required field (date, amount) that have no value
function markMissing(cell: HTMLTableCellElement, detail: QifDetail) {
    if (validator.isMissing(detail)) {
        cell.classList.add("orange");
        cell.classList.add("lighten-3");
    } else {
        cell.classList.remove("orange");
        cell.classList.remove("lighten-3");
    }
}

function changeRowColor(cell: HTMLTableCellElement, row: HTMLTableRowElement) {
    if ((+cell.textContent) < 0) {
        row.classList.add("red");
        row.classList.add("lighten-4");
    } else {
        row.classList.remove("red");
        row.classList.remove("lighten-4");
    }
}

ipcRenderer.on("close", () => {
    ipcRenderer.send("update:file", targetFile, targetFilename);
});

function changeWholeFile() {
    for (let i = 1; i < tableElement.rows.length; i++) {
        (tableElement.rows[i].cells[3].firstChild as HTMLLinkElement).onclick(null);
    }
}

function createButton(row: HTMLTableRowElement): HTMLElement {
    const btnElement = document.createElement("a");
    const iconElement = document.createElement("i");

    iconElement.classList.add("material-icons");
    iconElement.classList.add("small");
    iconElement.innerHTML = "autorenew";
    btnElement.onclick = () => {
        const amount = row.cells[2];
        if (!amount.textContent) { return; }
        amount.textContent = (-amount.textContent).toString();
        amount.onchange(null);
    };
    btnElement.classList.add("btn-floating");
    btnElement.classList.add("btn-small");
    btnElement.appendChild(iconElement);

    return btnElement;
}
