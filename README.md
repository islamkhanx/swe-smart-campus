# Smart Campus room availability

Two local implementations check the same fictional study room. Enter a start time in minutes after midnight and a duration of 1–120 minutes. Either form returns an availability decision and a reason. The sample clock is 09:00, and the existing booking runs from 10:00 to 11:00. Checking a time leaves the timetable unchanged.

## Run the checkers

Use Node.js 22 or newer. Open a terminal in `code/` and run `node scripts/serve.mjs`. The JavaScript form opens at [localhost:4176](http://127.0.0.1:4176/).

In a second terminal, open `low-code/` and run:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm start
```

Open the [Node-RED form](http://127.0.0.1:18816/check) or the [local flow editor](http://127.0.0.1:18816/editor/). The editor runs on loopback without a login. The importable workflow is in `low-code/flows.json`.

## Run the tests

From the repository root, run the JavaScript unit tests:

```sh
node --test code/tests/*.test.mjs
```

With both checkers running and Google Chrome installed, run:

```sh
cd tests
npm ci --ignore-scripts --no-audit --no-fund
npm test
node review-check.mjs
```

The shared suite applies the same 12 cases to both forms. The review checks cover malformed timetable rows, startup failures and execution of every declared case. Results are written to `rerun-results/`.
