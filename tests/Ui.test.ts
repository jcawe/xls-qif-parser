import { utils } from "xlsx";

const handlers: { [channel: string]: (...args: any[]) => void } = {};
const ipc = {
    invoke: jest.fn(),
    on: jest.fn((channel: string, handler: (...args: any[]) => void) => { handlers[channel] = handler; }),
    send: jest.fn(),
};
const written: string[] = [];
let sheet: any;

jest.mock("electron", () => ({ ipcRenderer: ipc }));
jest.mock("../src/IO/XlsxWorkbookReader", () => ({
    XlsxWorkbookReader: class { public read() { return { SheetNames: ["s"], Sheets: { s: sheet } }; } },
}));
jest.mock("../src/IO/FsFileWriter", () => ({
    FsFileWriter: class { public write(_path: string, content: string) { written.push(content); } },
}));

function fakeElement(): any {
    const element: any = {
        children: [] as any[],
        classes: new Set<string>(),
        dataset: {},
        firstChild: null,
        rows: [{ cells: [] }] as any[],
        style: {},
        textContent: "",
        appendChild(child: any) {
            element.children.push(child);
            element.firstChild = element.children[0];

            return child;
        },
        insertRow() {
            const row: any = fakeElement();
            row.cells = [];
            row.insertCell = () => {
                const cell = fakeElement();
                row.cells.push(cell);

                return cell;
            };
            element.rows.push(row);

            return row;
        },
        removeChild(child: any) {
            element.children = element.children.filter((c: any) => c !== child);
            element.firstChild = element.children[0] || null;
        },
    };
    element.classList = {
        add: (c: string) => element.classes.add(c),
        remove: (c: string) => element.classes.delete(c),
    };

    return element;
}

let elements: { [id: string]: any } = {};
(global as any).document = {
    createElement: () => fakeElement(),
    getElementById: (id: string) => elements[id] = elements[id] || fakeElement(),
    title: "",
};

describe("index view", () => {
    let confirmAnswer = true;
    const confirmMock = jest.fn(() => confirmAnswer);

    beforeAll(() => {
        (global as any).confirm = confirmMock;
        require("../src/index");
    });

    async function load(rows: any[][]) {
        sheet = utils.aoa_to_sheet(rows);
        ipc.invoke.mockImplementation(async (channel: string) =>
            channel === "dialog:open" ? { filePaths: ["a.xlsx"] } : { filePath: "out.qif" });
        await elements.btnAdd.onclick();
    }

    beforeEach(() => {
        written.length = 0;
        ipc.send.mockClear();
        confirmMock.mockClear();
    });

    it("saves without asking when every movement is complete", async () => {
        await load([["05/03/2022", "Shop", -10]]);
        await elements.btnSave.onclick();
        expect(confirmMock).not.toHaveBeenCalled();
        expect(written[0]).toBe("!Type:Bank\nD03/05/2022\nPShop\nT-10\n^\n");
    });

    it("skips the incomplete movements when the user accepts", async () => {
        confirmAnswer = true;
        await load([["05/03/2022", "Shop", -10], ["06/03/2022", "No amount", ""], ["", "No date", 5]]);
        await elements.btnSave.onclick();
        expect(confirmMock).toHaveBeenCalledWith(expect.stringContaining("2 movement(s)"));
        expect(written[0]).toBe("!Type:Bank\nD03/05/2022\nPShop\nT-10\n^\n");
    });

    it("does not save and opens the detail when the user wants to correct them", async () => {
        confirmAnswer = false;
        await load([["05/03/2022", "Shop", -10], ["06/03/2022", "No amount", ""]]);
        await elements.btnSave.onclick();
        expect(written).toHaveLength(0);
        expect(ipc.send).toHaveBeenCalledWith("window:detail", "a.xlsx", expect.anything());
    });

    it("keeps the incomplete movements in the loaded file after saving", async () => {
        confirmAnswer = true;
        await load([["06/03/2022", "No amount", ""]]);
        await elements.btnSave.onclick();
        elements.fileList.firstChild.children[1].onclick();
        expect(ipc.send.mock.calls[0][2].lines).toHaveLength(1);
    });

    it("replaces a file edited in the detail view and clears the list", () => {
        handlers["update:file"](null, { type: "Bank", lines: [] }, "a.xlsx");
        elements.btnClear.onclick();
        expect(elements.fileList.firstChild).toBeNull();
    });
});

describe("detail view", () => {
    let table: any;

    const file = {
        lines: [{
            details: [{ type: "D", value: "" }, { type: "P", value: "Shop" }, { type: "T", value: "-5" }],
        }],
        type: "Bank",
    };

    beforeAll(() => {
        jest.resetModules();
        elements = {};
        require("../src/detail");
        table = elements.table;
        ipc.send.mockClear();
    });

    it("highlights the missing fields and makes cells editable", () => {
        handlers.load(null, "a.xlsx", file);
        const row = table.rows[1];
        expect(row.cells[0].classes.has("orange")).toBe(true);
        expect(row.cells[1].classes.has("orange")).toBe(false);
        expect(row.cells[0].contentEditable).toBe("true");
        expect(row.classes.has("red")).toBe(true);
    });

    it("clears the highlight once the value is filled in", () => {
        const cell = table.rows[1].cells[0];
        cell.textContent = "01/01/2022";
        cell.oninput();
        expect(cell.classes.has("orange")).toBe(false);
        cell.textContent = "";
        cell.oninput();
        expect(cell.classes.has("orange")).toBe(true);
    });

    it("sends the corrected file back on close", () => {
        handlers.close();
        expect(ipc.send).toHaveBeenCalledWith("update:file", expect.anything(), "a.xlsx");
    });

    it("reverses the sign of every amount", () => {
        const row = table.rows[1];
        row.cells[2].textContent = "-5";
        elements.btnReverseAll.onclick();
        expect(row.cells[2].textContent).toBe("5");
    });
});
