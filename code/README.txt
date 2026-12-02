SIS 06 · Code-based room checker

Open a terminal in this code folder. Use Node.js 22 or newer.
  node scripts/serve.mjs

Open http://127.0.0.1:4176/ in a browser. Ctrl+C stops the local preview.
The sample data are a fixed clock at 09:00 and one booking from 10:00 to
11:00. Times are whole minutes after midnight. Every request is read-only.

From this folder, with the sibling tests directory retained:
  node --test tests/*.test.mjs
  node scripts/check.mjs

The JavaScript form and rules run without a package installation or account.
The SIS 06 version uses the Practice 12 parser, fixed timetable and validation
contract. It now checks every timetable row before reporting an overlap, and
keeps the form disabled until its entry module has finished setting up. The
fallback message explains how to recover when JavaScript is unavailable.

The scripts/check.mjs scan checks syntax and selected source patterns. The
separate common browser runner is documented in ../tests/README.txt.
