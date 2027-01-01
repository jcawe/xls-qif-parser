import { MovementEditor } from "../Models/MovementEditor";
import { QifDetailType } from "../Models/QifDetail";
import { QifLine } from "../Models/QifLine";
import { MovementValidator } from "../Validation/MovementValidator";

interface IRowView {
    line: QifLine;
    row: HTMLTableRowElement;
    cells: Map<QifDetailType, HTMLTableCellElement>;
}

/** Renders the movements as table rows and sends the user's edits to the editor. */
export class MovementTableView {
    /** The columns of the table, in order, by field type. */
    public static readonly columns = [QifDetailType.D, QifDetailType.P, QifDetailType.T];

    private rows: IRowView[] = [];

    constructor(
        private table: HTMLTableElement,
        private editor: MovementEditor,
        private validator: MovementValidator = new MovementValidator(),
    ) { }

    public render(): void {
        this.rows = [];
        this.editor.lines.forEach((line) => this.rows.push(this.renderLine(line)));
    }

    public reverseAll(): void {
        this.rows.forEach((item) => this.reverse(item));
    }

    private renderLine(line: QifLine): IRowView {
        const row = this.table.insertRow();
        const item: IRowView = { line, row, cells: new Map() };

        MovementTableView.columns.forEach((type) => {
            const cell = row.insertCell();
            const detail = this.editor.getDetail(line, type);
            cell.textContent = detail ? detail.value : "";
            cell.contentEditable = "true";
            cell.oninput = () => {
                this.editor.setValue(line, type, cell.textContent);
                this.refresh(item);
            };
            item.cells.set(type, cell);
        });
        row.insertCell().appendChild(this.createButton(item));
        this.refresh(item);

        return item;
    }

    private refresh(item: IRowView): void {
        this.toggle(item.row, this.editor.isNegative(item.line), ["red", "lighten-4"]);
        item.cells.forEach((cell, type) => {
            const detail = this.editor.getDetail(item.line, type);
            const missing = !!detail && this.validator.isMissing(detail);
            this.toggle(cell, missing, ["orange", "lighten-3"]);
        });
    }

    private toggle(element: HTMLElement, on: boolean, classes: string[]): void {
        classes.forEach((name) => on ? element.classList.add(name) : element.classList.remove(name));
    }

    private reverse(item: IRowView): void {
        if (!this.editor.reverseAmount(item.line)) { return; }
        item.cells.get(QifDetailType.T).textContent = this.editor.getDetail(item.line, QifDetailType.T).value;
        this.refresh(item);
    }

    private createButton(item: IRowView): HTMLElement {
        const btnElement = document.createElement("a");
        const iconElement = document.createElement("i");

        iconElement.classList.add("material-icons");
        iconElement.classList.add("small");
        iconElement.innerHTML = "autorenew";
        btnElement.onclick = () => this.reverse(item);
        btnElement.classList.add("btn-floating");
        btnElement.classList.add("btn-small");
        btnElement.appendChild(iconElement);

        return btnElement;
    }
}
