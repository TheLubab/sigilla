// No-op seed.
//
// The schema this script used to populate (`agencies`, `agencyCanvases`) was
// removed when persistence moved to the indexed_* / agencyNodes model. There is
// nothing to seed today — agencies and canvas nodes are created at runtime via
// the web app and backfilled by the indexer. This stub keeps `pnpm db:seed`
// green; repopulate it if a real fixture set is ever needed.

console.log("ℹ️  db:seed is a no-op — nothing to seed.");
process.exit(0);
