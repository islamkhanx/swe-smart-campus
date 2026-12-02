SIS 06 · Common browser tests

Start both local applications in separate terminals using the instructions
in ../code/README.txt and ../low-code/README.txt. Use Node.js 22+ and an
installed Google Chrome. In this tests folder run:

  npm ci --ignore-scripts --no-audit --no-fund
  npm test
  node review-check.mjs

The pinned Playwright Core driver uses the installed Chrome channel. An
alternative Chromium executable may be supplied in CHROME_BIN. The first npm
installation needs internet access. The two running applications are local.

cases.json is the shared input/expected-output plan. The runner enters values
in each real form and checks the returned decision, reason and visible message.
T8 snapshots the timetable before T1 and after T7. T9–T12 cover leading zeroes,
a repeated request, a blank start and exactly 120 minutes. A real outcome is
recorded for every planned row. A failed row makes the command exit nonzero.

By default observations are written to ../rerun-results/browser-results.json.
Set RESULTS_DIR to use a different directory for both commands. The review
checks exercise a malformed synthetic timetable in the JavaScript engine,
the browser with JavaScript disabled, the browser with its entry module
unavailable, and the number and order of cases executed by each runner track.
The blocked-module case deliberately simulates an asset failure. It is a
separate diagnostic and is excluded from the shared 12/12 score.
