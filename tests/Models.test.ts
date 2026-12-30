import { QifDetail, QifDetailType } from "../src/Models/QifDetail";
import { QifFile, QifFileType } from "../src/Models/QifFile";
import { QifLine } from "../src/Models/QifLine";

function detail(type: QifDetailType, value: string): QifDetail {
    const d = new QifDetail();
    d.type = type;
    d.value = value;
    return d;
}

function sampleFile(): QifFile {
    const line = new QifLine();
    line.details.push(detail(QifDetailType.D, "03/05/2022"), detail(QifDetailType.T, "-12.5"));
    const file = new QifFile();
    file.type = QifFileType.Bank;
    file.lines.push(line);
    return file;
}

describe("QifDetail", () => {
    it("starts empty", () => {
        const d = new QifDetail();
        expect(d.type).toBeNull();
        expect(d.value).toBeNull();
    });

    it("serialises type followed by value", () => {
        expect(detail(QifDetailType.P, "Purchase").toString()).toBe("PPurchase");
    });
});

describe("QifLine", () => {
    it("serialises an empty line as an empty string", () => {
        expect(new QifLine().toString()).toBe("");
    });

    it("copies details deeply", () => {
        const original = sampleFile().lines[0];
        const copy = new QifLine(original);
        copy.details[0].value = "changed";
        expect(original.details[0].value).toBe("03/05/2022");
    });
});

describe("QifFile", () => {
    it("serialises the header and each movement", () => {
        expect(sampleFile().toString()).toBe("!Type:Bank\nD03/05/2022\nT-12.5\n^\n");
    });

    it("serialises a file without movements", () => {
        const file = new QifFile();
        file.type = QifFileType.Cash;
        expect(file.toString()).toBe("!Type:Cash\n");
    });

    it("rebuilds a plain object, as received through Electron IPC", () => {
        const plain = JSON.parse(JSON.stringify(sampleFile()));
        expect(new QifFile(plain).toString()).toBe(sampleFile().toString());
    });
});
