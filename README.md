# xls-qif-parser

[![Windows build](https://img.shields.io/github/check-runs/jcawe/xls-qif-parser/master?nameFilter=build%20%2F%20build%20%28windows-latest%2C%20--win%20portable%2C%20release%2F%2A.exe%29&label=Windows%20build)](https://github.com/jcawe/xls-qif-parser/actions/workflows/release.yml?query=branch%3Amaster)
[![Linux build](https://img.shields.io/github/check-runs/jcawe/xls-qif-parser/master?nameFilter=build%20%2F%20build%20%28ubuntu-latest%2C%20--linux%20AppImage%2C%20release%2F%2A.AppImage%29&label=Linux%20build)](https://github.com/jcawe/xls-qif-parser/actions/workflows/release.yml?query=branch%3Amaster)
[![Tests](https://img.shields.io/github/check-runs/jcawe/xls-qif-parser/master?nameFilter=unit-tests&label=tests)](https://github.com/jcawe/xls-qif-parser/actions/workflows/coverage-badge.yml?query=branch%3Amaster)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjcawe%2Fxls-qif-parser%2Fbadges%2Fcoverage.json)](https://github.com/jcawe/xls-qif-parser/actions/workflows/coverage-badge.yml?query=branch%3Amaster)

Desktop app to convert Excel (`.xlsx`) files into QIF files, built with Electron and TypeScript.

## Usage

### 1. Install the app

Download the file for your system from the [latest release](https://github.com/jcawe/xls-qif-parser/releases/latest):

- **Windows**: run the `.exe` file. It is portable, so there is nothing to install.
- **Linux**: make the `.AppImage` file executable (`chmod +x <file>`) and run it.

The app loads its styles and icons from the internet, so the buttons have no icons when you are offline.

### 2. Prepare the spreadsheet

The app reads the first three columns of every sheet, in this order:

| A: date | B: concept | C: amount |
| --- | --- | --- |
| 02/01/2026 | Salary | 1850 |
| 05/01/2026 | Supermarket | -64.3 |

- **Remove the header row.** The app would export it as one more movement.
- Dates can be date cells or text written as `DD/MM/YYYY`.
- Amounts should be number cells. Text is copied as it is, so `1.234,56` would not be converted.
- Blank rows are ignored.

### 3. Load the files

Press **+** and choose one or more `.xlsx` files.

![Main window before loading any file](docs/images/main-empty.png)

The files appear in the list. Use the bin next to a file to remove it, or the button next to **+** to remove them all.
This never deletes the files from your computer.

![Main window with two files loaded](docs/images/main-loaded.png)

### 4. Review the movements

Click the name of a file to open its movements.

![Movements of a file, with negative amounts in red and a missing amount in orange](docs/images/movements.png)

- Click a date, concept or amount to edit it. Dates are shown, and must be written, as `MM/DD/YYYY`.
- Negative amounts are shown in red.
- Missing dates and amounts are shown in orange.
- The button in each row reverses the sign of its amount. The one in the header reverses them all.

Close the window to keep the changes. They only affect the exported file, never the original spreadsheet.

### 5. Save the QIF file

Press **Save QIF** and choose where to save it. All the files in the list are joined into a single QIF file of type
`Bank`.

If any movement has no date or no amount, the app asks what to do:

![Warning about a movement without date or amount](docs/images/incomplete-warning.png)

- **OK** leaves those movements out and saves the rest.
- **Cancel** opens the first file that has one, so you can correct it.

The result looks like this:

```text
!Type:Bank
D01/02/2026
PSalary
T1850
^
D01/05/2026
PSupermarket
T-64.3
^
```

## Development

You need Node.js 26 or later.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs the dependencies |
| `npm start` | Builds and opens the app |
| `npm test` | Runs the unit tests |
| `npm run test:coverage` | Runs the unit tests and shows the coverage |

The coverage badge shows the line coverage of the `master` branch and is refreshed on every merge.
