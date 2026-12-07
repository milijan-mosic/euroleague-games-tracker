import { MongoClient } from "mongodb";
import { getEnvVar } from "../utils.js";

const mongoURI = getEnvVar("MONGO_URI");
const dbName = getEnvVar("DB_NAME");

export const client = new MongoClient(mongoURI);
await client.connect();
export const db = client.db(dbName);
