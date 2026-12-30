// End-to-end check of a packaged build: load an xlsx, reverse the sign, save the QIF.
// Usage: node tests/e2e/smoke.js <executable> [extra args...]
// The native file dialogs are replaced through the main-process inspector.
const assert = require("assert");
const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const XLSX = require("xlsx");

const [exe, ...extraArgs] = process.argv.slice(2);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "qif-e2e-"));
const input = path.join(dir, "movements.xlsx");
const output = path.join(dir, "result.qif");
const PORT = 9229;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(what, check) {
    for (let i = 0; i < 120; i++) {
        const value = await check().catch(() => undefined);
        if (value) { return value; }
        await wait(1000);
    }
    throw new Error("Timed out waiting for " + what);
}

async function connect() {
    const url = await until("the inspector", async () =>
        (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json())[0].webSocketDebuggerUrl);
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    const pending = {};
    let id = 0;
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (pending[d.id]) { pending[d.id](d.result); } };

    // Runs code in the Electron main process
    return (body) => new Promise((resolve, reject) => {
        pending[++id] = (res) => res.exceptionDetails
            ? reject(new Error(res.result.description))
            : resolve(res.result.value);
        const expression = `(async () => {
            const electron = process.mainModule.require("electron");
            const windows = () => electron.BrowserWindow.getAllWindows();
            const main = () => windows().find((w) => !w.getParentWindow());
            const detail = () => windows().find((w) => w.getParentWindow());
            const run = (w, code) => w.webContents.executeJavaScript(code);
            ${body}
        })()`;
        ws.send(JSON.stringify({
            id, method: "Runtime.evaluate",
            params: { expression, awaitPromise: true, returnByValue: true, includeCommandLineAPI: true },
        }));
    });
}

(async () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([["05/03/2022", "Purchase", -10]]), "s");
    XLSX.writeFile(workbook, input);

    const app = spawn(exe, [...extraArgs, `--inspect=${PORT}`], { stdio: "inherit" });
    try {
        const evaluate = await connect();
        await until("the main window", () => evaluate(
            `return main() && run(main(), "!!document.getElementById('btnAdd').onclick")`));
        await evaluate(`
            electron.dialog.showOpenDialog = async () => ({ filePaths: [${JSON.stringify(input)}] });
            electron.dialog.showSaveDialog = async () => ({ filePath: ${JSON.stringify(output)} });
            await run(main(), "document.getElementById('btnAdd').click()");`);
        await until("the file in the list", () => evaluate(
            `return run(main(), "document.querySelectorAll('#fileList li').length === 1")`));

        await evaluate(`await run(main(), "document.querySelector('#fileList li a:last-child').click()")`);
        await until("the detail rows", () => evaluate(
            `return detail() && run(detail(), "document.getElementById('table').rows.length === 2")`));
        await evaluate(`await run(detail(), "document.getElementById('btnReverseAll').click()"); detail().close();`);
        await until("the detail window to close", () => evaluate("return !detail()"));

        await evaluate(`await run(main(), "document.getElementById('btnSave').click()")`);
        const qif = await until("the QIF file", async () => fs.readFileSync(output, "utf8"));
        assert.strictEqual(qif, "!Type:Bank\nD03/05/2022\nPPurchase\nT10\n^\n");
        console.log("OK: the packaged application produced the expected QIF");
        evaluate("electron.app.exit(0)").catch(() => undefined);
        await wait(2000);
    } finally {
        if (process.platform === "win32") {
            spawnSync("taskkill", ["/pid", String(app.pid), "/t", "/f"]);
        } else {
            app.kill();
        }
    }
    process.exit(0);
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
