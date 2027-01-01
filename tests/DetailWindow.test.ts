const handlers: { [channel: string]: (...args: any[]) => void } = {};
const send = jest.fn();

jest.mock("electron", () => ({
    ipcRenderer: { on: (channel: string, fn: any) => { handlers[channel] = fn; }, send: (...a: any[]) => send(...a) },
}));

function fakeElement(): any {
    const element: any = {
        children: [] as any[],
        textContent: "",
        appendChild(child: any) { element.children.push(child); return child; },
        insertCell() { return element.appendChild(fakeElement()); },
        insertRow() { return element.appendChild(fakeElement()); },
        classList: { add: jest.fn(), remove: jest.fn() },
    };

    return element;
}

describe("detail window", () => {
    const table = fakeElement();
    const button = fakeElement();

    beforeAll(() => {
        (global as any).document = {
            createElement: () => fakeElement(),
            getElementById: (id: string) => id === "table" ? table : button,
            title: "",
        };
        require("../src/detail");
    });

    it("ignores the reverse button before a file is loaded", () => {
        expect(() => button.onclick()).not.toThrow();
    });

    it("renders the loaded file, reverses it and sends it back on close", () => {
        const file = { type: null, lines: [{ details: [{ type: "T", value: "2" }] }] };
        handlers.load({}, "name.xls", file);
        expect((global as any).document.title).toBe("name.xls");
        expect(table.children).toHaveLength(1);

        button.onclick();
        expect(file.lines[0].details[0].value).toBe("-2");

        handlers.close();
        expect(send).toHaveBeenCalledWith("update:file", file, "name.xls");
    });
});
