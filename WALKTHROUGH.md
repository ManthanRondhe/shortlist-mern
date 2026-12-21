# Shortlist walkthrough

## Demonstrate the app in two minutes

1. Start the MERN demo with `npm run demo`. Open the Network panel in your browser. Reload and point out the GET request and the stage totals.
2. Add a fictional role. Inspect the POST response. MongoDB assigns an ID and Mongoose manages timestamps. Refresh to confirm the write survived.
3. Move the role to Interview and schedule a follow-up. Show that PUT sends the complete editable record. Filter by Interview and type the company name.
4. Cancel a deletion first, then confirm. Show the DELETE response and the updated counts. Stop the demo to discard its temporary database.

## How a save travels through the system

The editor reads FormData and validates it with the schema shared by React and Express. The API client serializes the parsed fields into JSON. Express limits the body size, checks its media type and validates the payload again because clients can bypass browser checks. The strict schema also rejects unexpected fields such as a client-supplied ID.

Mongoose sends the write to MongoDB. The update handler requests the document after the write so the response includes current timestamps. React replaces the old row by ID and moves the saved row to the front. Counts and filtered results are calculated from that list. A failed request keeps the editor open for correction.

## Questions to practice

**Why add a second sort field?** Two writes can share a millisecond. Sorting by descending ID breaks ties consistently. With an equality filter on owner, the compound index matches both sort keys. It costs storage and extra work on writes. The API test forces a tie and checks the response order and index definition. It does not measure production latency.

**Why keep dates as strings?** Follow-ups refer to calendar days. Zero-padded ISO dates compare in chronological order, and the UI interprets them in local time. A scheduled notification would need an explicit time and time zone.

**What happens if another client deletes the record?** A malformed ID returns 400. A valid ID with no record returns 404. Concurrent edits currently use last-write-wins. A version field checked during update could prevent silent overwrites.

**What would change for a hosted multi-user service?** Authenticate each user and scope every query by owner. Replace the temporary browser identifier with a durable account ID and use cursor pagination. Keep Atlas credentials in server environment variables. The current local server has no user isolation, which is why the public preview uses per-tab sample data.

**How do the tests complement each other?** Node tests call the API against temporary MongoDB and inspect stored documents. Playwright checks the user experience across refreshes and desktop and narrow viewports. Preview mode tests the browser adapter separately.

