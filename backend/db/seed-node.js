// Seeds the same data from ./data/*.json using the Node driver.
// Run: node --env-file=.env seed-node.js   (needs MONGO_URI and DB_NAME in .env)
import { readFile } from "node:fs/promises";
import { MongoClient, BSON } from "mongodb";

const COLLECTIONS = [
  "leagues",
  "seasons",
  "teams",
  "arenas",
  "coaches",
  "players",
  "games",
];

const client = new MongoClient(process.env.MONGO_URI);
await client.connect();
const db = client.db(process.env.DB_NAME ?? "euroleague");

await db.dropDatabase();
for (const name of COLLECTIONS) {
  const text = await readFile(
    new URL(`./data/${name}.json`, import.meta.url),
    "utf8",
  );
  const docs = BSON.EJSON.parse(text); // turns {"$date": ...} into real Dates
  await db.collection(name).insertMany(docs);
  console.log(`${name}: ${docs.length}`);
}

await client.close();
