import { WorkBook } from "xlsx";
import { IFileWriter } from "../IO/IFileWriter";
import { IWorkbookReader } from "../IO/IWorkbookReader";
import { QifFile, QifFileType } from "../Models/QifFile";
import { IParser } from "../Parsers/IParser";
import { ISerializer } from "../Serializers/ISerializer";

export class XlsQifParseManager {
    public parser: IParser<WorkBook, QifFile>;
    constructor(
        parser: IParser<WorkBook, QifFile>,
        private reader: IWorkbookReader,
        private serializer: ISerializer<QifFile>,
        private writer: IFileWriter,
    ) {
        this.parser = parser;
    }

    public convert(srcPath: string, destPath: string, fileType: QifFileType) {
        const file = this.import(srcPath, fileType);

        this.writeFile(file, destPath);
    }

    public convertFile(file: QifFile, destPath: string) {
        this.writeFile(file, destPath);
    }

    public convertFiles(files: QifFile[], destPath: string) {
        this.writeFile(this.joinFiles(files, files[0].type), destPath);
    }

    public import(srcPath: string, fileType: QifFileType): QifFile {
        const file = this.parser.parse(this.reader.read(srcPath));
        file.type = fileType;

        return file;
    }

    private joinFiles(files: QifFile[], fileType: QifFileType): QifFile {
        const newFile = new QifFile();
        newFile.type = fileType;

        return files.reduce((p, c) => {
            c.lines.forEach((line) => p.lines.push(line));

            return p;
        }, newFile);
    }

    private writeFile(file: QifFile, destPath: string) {
        this.writer.write(destPath, this.serializer.serialize(file));
    }
}
