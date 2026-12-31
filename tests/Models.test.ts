import { QifDetail, QifDetailType } from "../src/Models/QifDetail";
import { QifFile, QifFileType } from "../src/Models/QifFile";
import { QifLine } from "../src/Models/QifLine";
import { QifSerializer } from "../src/Serializers/QifSerializer";

function detail(type: QifDetailType, value: string): QifDetail {
    const d = new QifDetail();
    d.type = type;
    d.value = value;
    return d;
}

const serialize = (file: QifFile) => new QifSerializer().serialize(file);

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
});

describe("QifLine", () => {
    it("copies details deeply", () => {
        const original = sampleFile().lines[0];
        const copy = new QifLine(original);
        copy.details[0].value = "changed";
        expect(original.details[0].value).toBe("03/05/2022");
    });
});

describe("QifFile", () => {
    it("rebuilds a plain object, as received through Electron IPC", () => {
        const plain = JSON.parse(JSON.stringify(sampleFile()));
        expect(serialize(new QifFile(plain))).toBe(serialize(sampleFile()));
    });
});

describe("QifSerializer", () => {
    it("serialises the header and each movement", () => {
        expect(serialize(sampleFile())).toBe("!Type:Bank\nD03/05/2022\nT-12.5\n^\n");
    });

    it("serialises a file without movements", () => {
        const file = new QifFile();
        file.type = QifFileType.Cash;
        expect(serialize(file)).toBe("!Type:Cash\n");
    });

    it("serialises a movement without details as a bare separator", () => {
        const file = sampleFile();
        file.lines = [new QifLine()];
        expect(serialize(file)).toBe("!Type:Bank\n^\n");
    });
});
