// Short seed: reads data/*.json instead of holding the data inline.
// Run it from the folder that contains data/:  mongosh --file seed-short.mongosh.js
const fs = require("fs");
const load = (name) =>
  EJSON.parse(fs.readFileSync(`../data/${name}.json`, "utf8")); // EJSON turns {"$date": ...} into real dates

db = db.getSiblingDB("euroleague");
db.dropDatabase();

[
  "leagues",
  "seasons",
  "teams",
  "arenas",
  "coaches",
  "players",
  "games",
].forEach((name) => {
  db.createCollection(name);
  db[name].insertMany(load(name));
  print(name, db[name].countDocuments());
});
