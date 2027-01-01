import { FileListView } from "../src/Views/FileListView";

function fakeElement(): any {
    const element: any = {
        children: [] as any[],
        classes: new Set<string>(),
        dataset: {},
        firstChild: null,
        style: {},
        appendChild(child: any) {
            element.children.push(child);
            element.firstChild = element.children[0];

            return child;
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

describe("FileListView", () => {
    let list: any;
    let button: any;
    let onOpen: jest.Mock;
    let onRemove: jest.Mock;
    let view: FileListView;

    beforeEach(() => {
        (global as any).document = { createElement: () => fakeElement() };
        list = fakeElement();
        button = fakeElement();
        onOpen = jest.fn();
        onRemove = jest.fn();
        view = new FileListView(list, button, onOpen, onRemove);
    });

    it("adds an item that opens the file and enables the save button", () => {
        view.add("a.xlsx");
        const item = list.firstChild;
        expect(item.dataset.filename).toBe("a.xlsx");
        expect(item.children[1].textContent).toBe("a.xlsx");
        item.children[1].onclick();
        expect(onOpen).toHaveBeenCalledWith("a.xlsx");
        expect(button.classes.has("pulse")).toBe(true);
        expect(button.classes.has("disabled")).toBe(false);
    });

    it("removes one item and disables the save button when the list is empty", () => {
        view.add("a.xlsx");
        list.firstChild.children[0].onclick();
        expect(onRemove).toHaveBeenCalledWith("a.xlsx");
        expect(list.firstChild).toBeNull();
        expect(button.classes.has("disabled")).toBe(true);
        expect(button.classes.has("pulse")).toBe(false);
    });

    it("clears every item", () => {
        view.add("a.xlsx");
        view.add("b.xlsx");
        view.clear();
        expect(onRemove).toHaveBeenCalledTimes(2);
        expect(list.firstChild).toBeNull();
    });
});
