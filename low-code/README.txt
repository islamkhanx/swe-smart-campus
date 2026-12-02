STUDY ROOM A | NODE-RED IMPLEMENTATION

Run locally
1. Use Node.js with npm. The observed run used Node.js 22.16.0 and Node-RED 4.1.7.
2. Open a terminal in this low-code folder.
3. Install the pinned runtime with npm ci --ignore-scripts --no-audit --no-fund
4. Start it with npm start
5. Open http://127.0.0.1:18816/check to check availability.
6. Open http://127.0.0.1:18816/editor/ to inspect or change the workflow.
7. Press Ctrl+C in the terminal when finished.

The initial package download requires internet access. Checks run locally. You can use the free open-source runtime without registration or a paid plan. The editor can deploy flows. Keep the included loopback binding on a trusted computer.

Inspect the flow
The Initialize timetable node holds the sample clock and bookings. The first request initializes the in-memory timetable. Later requests read the same flow context. Open Check rules in order to inspect each JSONata condition and its output. Open Render checker to inspect the form. Availability checks have no connection to a database, calendar or external API. Stopping the instance clears its in-memory data.

To move the project, copy this folder and repeat the install and start steps. Alternatively, import flows.json in an existing compatible Node-RED editor. Its HTTP form uses the /check endpoint at the site root. The host, port and editor permissions belong to the receiving instance. To review a change, export the edited flow and compare the JSON in version control. Avoid committing the local user directory, which may contain configuration and credentials.

Platform documentation
https://nodered.org/about/
https://nodered.org/docs/getting-started/local
