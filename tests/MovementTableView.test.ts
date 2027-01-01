import { MovementEditor } from "../src/Models/MovementEditor";
import { QifDetailType } from "../src/Models/QifDetail";
import { QifFile } from "../src/Models/QifFile";
import { MovementTableView } from "../src/Views/MovementTableView";

function fakeElement(): any {
    const element: any = {
        children: [] as any[],
        classes: new Set<string>(),
        textContent: "",
        appendChild(child: any) { element.children.push(child); return child; },
        insertCell() { return element.appendChild(fakeElement()); },
        insertRow() { return element.appendChild(fakeElement()); },
    };
    element.classList = {
        add: (c: string) => element.classes.add(c),
        remove: (c: string) => element.classes.delete(c),
    };

    return element;
}

function createFile(): QifFile {
    const line = (date: string, concept: string, amount: string) => ({
        details: [
            { type: QifDetailType.T, value: amount },
            { type: QifDetailType.D, value: date },
            { type: QifDetailType.P, value: concept },
        ],
    });

    return new QifFile({ type: null, lines: [line("01/01/2020", "shop", "-3"), line("", "pay", "4")] } as QifFile);
}

describe("MovementTableView", () => {
    let table: any;
    let file: QifFile;
    let view: MovementTableView;

    beforeEach(() => {
        (global as any).document = { createElement: () => fakeElement() };
        table = fakeElement();
        file = createFile();
        view = new MovementTableView(table, new MovementEditor(file));
        view.render();
    });

    const cells = (row: number) => table.children[row].children;

    it("renders a row per movement with the columns by field type", () => {
        expect(table.children).toHaveLength(2);
        expect(cells(0).slice(0, 3).map((c: any) => c.textContent)).toEqual(["01/01/2020", "shop", "-3"]);
        expect(cells(0)).toHaveLength(4);
    });

    it("marks negative rows and missing cells", () => {
        expect(table.children[0].classes.has("red")).toBe(true);
        expect(table.children[1].classes.has("red")).toBe(false);
        expect(cells(1)[0].classes.has("orange")).toBe(true);
        expect(cells(0)[0].classes.has("orange")).toBe(false);
    });

    it("renders an empty cell for a detail the line does not have", () => {
        file.lines[0].details.pop();
        const other = fakeElement();
        new MovementTableView(other, new MovementEditor(file)).render();
        expect(other.children[0].children[1].textContent).toBe("");
    });

    it("updates the model and the colors when a cell is edited", () => {
        const amount = cells(1)[2];
        amount.textContent = "-8";
        amount.oninput();
        expect(file.lines[1].details[0].value).toBe("-8");
        expect(table.children[1].classes.has("red")).toBe(true);

        const date = cells(1)[0];
        date.textContent = "02/02/2020";
        date.oninput();
        expect(date.classes.has("orange")).toBe(false);
    });

    it("reverses one amount with the row button", () => {
        cells(0)[3].children[0].onclick();
        expect(cells(0)[2].textContent).toBe("3");
        expect(file.lines[0].details[0].value).toBe("3");
        expect(table.children[0].classes.has("red")).toBe(false);
    });

    it("reverses every amount and skips the empty ones", () => {
        file.lines[1].details[0].value = "";
        cells(1)[2].textContent = "";
        view.reverseAll();
        expect(cells(0)[2].textContent).toBe("3");
        expect(cells(1)[2].textContent).toBe("");
    });
});
