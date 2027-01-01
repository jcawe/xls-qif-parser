/** Renders the list of loaded files and the state of the save button. */
export class FileListView {
    constructor(
        private listElement: HTMLElement,
        private saveButton: HTMLElement,
        private onOpen: (name: string) => void,
        private onRemove: (name: string) => void,
    ) { }

    public add(name: string): void {
        this.listElement.appendChild(this.createItem(name));
        this.updateSaveButton();
    }

    public clear(): void {
        while (this.listElement.firstChild) {
            this.remove(this.listElement.firstChild as HTMLElement);
        }
    }

    public updateSaveButton(): void {
        if (this.listElement.firstChild) {
            this.saveButton.classList.remove("disabled");
            this.saveButton.classList.add("pulse");
        } else {
            this.saveButton.classList.add("disabled");
            this.saveButton.classList.remove("pulse");
        }
    }

    private remove(item: HTMLElement): void {
        this.onRemove(item.dataset.filename);
        this.listElement.removeChild(item);
        this.updateSaveButton();
    }

    private createItem(text: string): HTMLElement {
        const linkElement = document.createElement("a");
        const listItemElement = document.createElement("li");
        const removeBtnElement = this.createRemoveButton(listItemElement);

        linkElement.textContent = text;
        linkElement.onclick = () => this.onOpen(text);
        linkElement.href = "#!";
        listItemElement.dataset.filename = text;
        listItemElement.appendChild(removeBtnElement);
        listItemElement.appendChild(linkElement);
        listItemElement.classList.add("collection-item");

        return listItemElement;
    }

    private createRemoveButton(listItemElement: HTMLElement): HTMLElement {
        const removeBtnElement = document.createElement("a");
        const removeIcon = document.createElement("i");

        removeIcon.classList.add("material-icons");
        removeIcon.classList.add("small");
        removeIcon.innerHTML = "delete";
        removeBtnElement.onclick = () => this.remove(listItemElement);
        removeBtnElement.classList.add("btn-floating");
        removeBtnElement.classList.add("btn-small");
        removeBtnElement.style.marginRight = "10px";
        removeBtnElement.appendChild(removeIcon);

        return removeBtnElement;
    }
}
