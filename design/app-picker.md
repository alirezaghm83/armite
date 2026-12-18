# App picker interactions

- The app label toggles selection. Direct download opens the chosen publisher URL independently. The info button shows package details, evidence and the publisher page.
- Search, category, availability and the selected filter intersect. Counts in the rail reflect the other filters. Select all adds the remaining available matches.
- Formats chosen before selection last for the page session. Selected variants persist in local storage and in share links. Starter packs preview their members and only add missing apps.
- The tray leads to review. Users can change formats, remove an app, copy direct URLs, share the setup or export a file. Closing export returns to review.

## Browser regression checks

1. Check the catalog at 320, 390, 768, 1024 and 1440 px, in light and dark themes. Check focus, reduced motion and page width.
2. Press slash to search. Choose Telegram ZIP, search for another app, then return and use Select all. Check that the source panel, link and export all reflect ZIP.
3. Add a pack twice and remove one item. Check that unrelated choices survive. Change a format near the bottom of a long review list and verify scroll position.
4. Save an aria2 file and compare URLs and published checksums with the catalog. Open the shared URL in a fresh session and test reload persistence separately.
5. Block clipboard access and check manual copy. Test a search with unavailable matches, reset after no matches, then simulate a failed catalog fetch and retry.
