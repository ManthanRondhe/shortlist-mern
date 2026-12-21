# Shortlist

Shortlist is a personal job application tracker. It puts the role, current stage, notes and next follow-up in one place so you can pick up a search without digging through email.

[Open the live MERN app](https://shortlist-mern.onrender.com/) · [Browse sample data](https://manthanrondhe.github.io/shortlist-mern/) · [Implementation walkthrough](WALKTHROUGH.md)

**Try the full stack.** The Render app uses Express and MongoDB Atlas. Allow about a minute for a cold start. Choose **Add application**, enter a fictional company and role, then refresh to see the saved record. Each browser starts with an empty workspace. Records expire 24 hours after their last write.

The GitHub Pages sample dashboard stores changes in the current tab. The screenshot below shows that sample dataset.

![Shortlist dashboard with sample applications](demo.png)

## Try it locally

Use Node.js 24 and npm. Run these commands from a terminal.

```sh
git clone https://github.com/ManthanRondhe/shortlist-mern.git
cd shortlist-mern
npm ci
npm run demo
```

Open [Shortlist on localhost](http://127.0.0.1:3000). Demo mode starts an isolated MongoDB process with eight fictional applications. The first run downloads a MongoDB binary (about 882 MB on the tested Windows machine). Allow several minutes. Stopping the demo discards changes.

1. Choose **Add application**. Enter a company and role, then save.
2. Open the row, move it from Saved to Interview, add a date and notes, then save. Today's and overdue follow-ups appear in red.
3. Select Interview and search by role, company or location. Stage counts always show totals across the workspace.
4. Reopen the row to edit it or choose Delete and confirm.

### Keep your applications

Start a local MongoDB instance or create a root `.env` file with `MONGODB_URI` set to a MongoDB connection string including the database name. Keep credentials out of Git. These are the defaults.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/shortlist
PORT=3000
```

```sh
npm run build
npm start
```

The server waits for MongoDB before listening. If startup fails, check the connection string and database availability. Rebuild after changing the frontend. Use Ctrl+C to stop the server.

## Design

- **React + Vite** — `src/main.jsx` owns dashboard state. `Editor.jsx` handles form state and confirmation, `FollowUp.jsx` formats dates, and `api.js` handles HTTP and error responses. The dashboard derives counts and filtered results from one list. Writes update the list only after the server confirms them. A failed save keeps the form open.
- **Shared validation** — `shared.js` defines the stages and a strict Zod schema. The server validates every write independently. Date-only strings keep follow-ups on the selected calendar day across time zones.
- **Express on Node.js** — `server/start.js` connects to MongoDB and starts the process. `server/api.js` serves the Vite build and handles JSON requests on the same origin.
- **MongoDB + Mongoose** — `server/job.js` defines one document per application with automatic creation and update timestamps. A compound index on owner, updatedAt and _id supports newest-first retrieval with stable ordering on ties. The list uses lean reads to avoid building full Mongoose documents.

| Request | Success |
| --- | --- |
| GET /api/jobs | 200, all applications ordered by most recently updated |
| POST /api/jobs | 201, created document |
| PUT /api/jobs/:id | 200, updated document |
| DELETE /api/jobs/:id | 200, deleted document |

Send JSON for POST and PUT. Both require company, role and stage. Omitted optional fields reset to empty strings.

```json
{"company":"Aurora","role":"Engineer","stage":"Applied","location":"Remote","followUp":"2027-02-08","notes":"Ask about team structure"}
```

Errors return an `error` message. Invalid fields and malformed IDs return 400, missing records 404, oversized requests 413 and unsupported write formats 415.

## Verification

- `npm test` starts temporary MongoDB and calls Express over HTTP. It checks persistence, invalid updates, deletion, stale IDs, malformed JSON, content types and field validation.
- `npm run test:browser` builds the client, launches a separate demo on port 3187 and uses Playwright with installed Chrome. It regenerates the screenshot and exercises creation, reload, editing, filtering, search and deletion, including a 375px viewport. Set `BROWSER_CHANNEL=msedge` to use installed Edge instead.

- To test the static version, run `npm run build:preview`, set `TEST_PREVIEW=1` and run `node scripts/browser.js`. The preview build goes into the ignored preview directory.

### Live deployment checks

On Render, a temporary application was created, retrieved, edited and deleted. A second visitor could neither list nor modify that record. The API rejected an invalid stage. A separate Chrome run verified the form, reload, stage filter, search, 375px layout and deletion against the live service.

## AI development experience

Codex assisted with implementation and testing. I used [Code0 for VS Code](https://marketplace.visualstudio.com/items?itemName=frigga.code0) version 2.3.5 in three interactive reviews through OpenRouter’s Auto (free) option. Each prompt described the relevant code and asked for read-only advice. I checked the suggestions against the implementation and added regression tests.

### 1. React editor and failed saves

I asked Code0 to review how the dashboard and editor share responsibility for a save. It suggested testing an invalid PUT for duplicate rows and visible errors. Code0 expected 422. I checked the Express validation handler and used the actual contract, **400**. The application calls the field `stage`, so the [Chrome test](scripts/browser.js) adds an unexpected `status` field after client validation and sends the request to Express.

The test passed. The editor showed an error and kept the selected stage and date. One unchanged row remained in the list, and retrying saved the draft successfully.

### 2. MongoDB sorting and expiry

I asked how to check the workspace query and its indexes. Code0 recommended checking a future-dated record, the compound index and the separate TTL index. I adapted the example to Mongoose with `Job.find().lean()` and inspected the actual indexes using `Job.collection.indexes()`.

The [database test](test/api.test.js) confirmed the key order and zero-second TTL setting. A query plan with an explicit index hint showed an index scan without a separate sort. This checks what the index can do. The planner can choose a different plan on real data. A separate API assertion checks that expired records disappear from results even if MongoDB has yet to delete them.

### 3. Protecting server-managed fields

I asked Code0 for missing cases in the visitor isolation tests. It proposed submitting client-controlled ownership and expiry fields and retrying a write without the workspace cookie. I tested each field separately on both POST and PUT, then compared document counts and the full original document in MongoDB.

The [hosted-mode tests](test/api.test.js) passed. Forged fields returned **400**, missing cookies returned **401**, and the rejected requests left the database unchanged.

### Earlier codebase analysis

I also used the extension’s bundled local indexer directly against Git commits. Two findings helped check the application structure.

| Activity | Code0 finding | Independent check and outcome |
| --- | --- | --- |
| API review | At `fee84f8` the catalog reported zero routes with a shared path variable. | I inspected the handlers and changed their paths to literals. At `525202c` all four method/path pairs appeared. The HTTP suite exercises each pair. |
| Frontend integration | At `525202c` the unresolved import pointed from the React entry point to `./style.css`. | I checked the source tree, added the stylesheet and built the client with Vite. At `be78f4d` there were zero unresolved imports. |

## Limitations

Default local mode is single-user. Keep it private. Use hosted demo mode for public previews. Search loads all records into the browser, so large datasets would need server-side filtering and pagination. Concurrent edits use the last saved version. Follow-ups are visual reminders only.

## Hosted MERN demo

[Deploy to Render](https://render.com/deploy?repo=https://github.com/ManthanRondhe/shortlist-mern) with a separate MongoDB Atlas M0 database. Check that the service plan is Free. Enter the Atlas driver URI as the MONGODB_URI secret in Render. Use a database user with readWrite access to the shortlist database only. In Atlas Network Access, allow the outbound ranges shown under Connect → Outbound in Render. Redeploy after the network rules become active if the initial connection failed. Automatic deployment is off.

The service serves the React build and API together. The hosted dashboard starts empty. Use fictional records only. A secure HTTP-only cookie identifies each browser workspace. The API applies the workspace filter to every operation, limits requests and hides records 24 hours after their last write. MongoDB removes expired records asynchronously. Clearing the cookie loses access. This is a temporary demo without user accounts. The free service may take a minute to wake up.
