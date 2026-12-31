import fs = require("fs");
import { IFileWriter } from "./IFileWriter";

export class FsFileWriter implements IFileWriter {
    public write(path: string, content: string): void {
        fs.writeFile(path, content, (err) => { if (err) { throw err.message; } });
    }
}
