# Project conventions

- Write everything that goes to GitHub in English: code, comments, test names, commit messages, branch names, PR titles and descriptions, issues and review comments.
- Never merge pull requests; the maintainer reviews and merges them.
- Run `npm test` and `npm run build` before pushing.

## Code and tests

- Follow the SOLID principles.
- Write code, identifiers and comments in English.
- Add unit tests for everything you develop.
- Every file under `src/` that a pull request adds or changes needs at least 80% coverage of lines, statements, branches and functions. If the file was not covered before, add the missing tests in the same pull request.
- Check it with `npm run test:coverage` and then `npm run check:coverage`.
- Never lower the threshold, exclude files from coverage or edit the workflows to make a check pass.
