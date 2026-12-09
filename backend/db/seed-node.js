import { readFile } from "node:fs/promises";
import { BSON } from "mongodb";

const COLLECTIONS = [
  "leagues",
  "seasons",
  "teams",
  "arenas",
  "coaches",
  "players",
  "games",
];

if (!process.env.DB_NAME) throw new Error("DB_NAME is not set");

export async function seed(db) {
  await db.dropDatabase();
  const counts = {};
  for (const name of COLLECTIONS) {
    const text = await readFile(
      new URL(`../data/${name}.json`, import.meta.url),
      "utf8",
    );
    const docs = BSON.EJSON.parse(text);
    await db.collection(name).insertMany(docs);
    counts[name] = docs.length;
  }
  return counts;
}
