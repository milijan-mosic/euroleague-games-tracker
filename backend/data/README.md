# EuroLeague 2026-27 seed data

## Run

- **mongosh, full script:** `mongosh --file seed.mongosh.js`, or paste one `insertMany` block at a time.
- **mongosh, short script:** run `mongosh --file seed-short.mongosh.js` from this folder. It reads `data/*.json`.
- **Node:** put `MONGO_URI` and `DB_NAME` in `.env`, then `node --env-file=.env seed-node.js`.
