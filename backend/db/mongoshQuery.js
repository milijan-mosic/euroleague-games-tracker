// One query definition, two uses: the API runs it, and the same query is printed
// as a mongosh command you can paste into the shell for screenshots.
import { ObjectId } from "mongodb";
import { getEnvVar } from "../utils.js";

const logQueries = getEnvVar("LOG_QUERIES");

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

// Turns a JS value into mongosh source code.
export function toShell(v) {
  if (v === null) return "null";
  if (v instanceof Date) return `ISODate("${v.toISOString()}")`;
  if (v instanceof ObjectId) return `ObjectId("${v.toHexString()}")`;
  if (v instanceof RegExp) return v.toString();
  if (Array.isArray(v)) return `[${v.map(toShell).join(", ")}]`;
  if (typeof v === "object") {
    const parts = Object.entries(v).map(
      ([k, val]) => `${IDENT.test(k) ? k : JSON.stringify(k)}: ${toShell(val)}`,
    );
    return parts.length ? `{ ${parts.join(", ")} }` : "{}";
  }
  return JSON.stringify(v); // strings, numbers, booleans
}

// spec = { filter, projection?, sort?, skip?, limit? }
export function findToShell(
  collection,
  { filter = {}, projection, sort, skip, limit },
) {
  let cmd = `db.${collection}.find(${toShell(filter)}${projection ? `, ${toShell(projection)}` : ""})`;
  if (sort) cmd += `.sort(${toShell(sort)})`;
  if (skip) cmd += `.skip(${skip})`;
  if (limit) cmd += `.limit(${limit})`;
  return cmd;
}

// Runs the query with the Node driver and logs the mongosh version.
export async function runFind(db, collection, spec) {
  if (logQueries) console.log(findToShell(collection, spec));
  let cursor = db
    .collection(collection)
    .find(
      spec.filter ?? {},
      spec.projection ? { projection: spec.projection } : {},
    );
  if (spec.sort) cursor = cursor.sort(spec.sort);
  if (spec.skip) cursor = cursor.skip(spec.skip);
  if (spec.limit) cursor = cursor.limit(spec.limit);
  return cursor.toArray();
}

export async function runCount(db, collection, filter = {}) {
  if (logQueries)
    console.log(`db.${collection}.countDocuments(${toShell(filter)})`);
  return db.collection(collection).countDocuments(filter);
}

export async function runAggregate(db, collection, pipeline) {
  if (logQueries)
    console.log(`db.${collection}.aggregate(${toShell(pipeline)})`);
  return db.collection(collection).aggregate(pipeline).toArray();
}
