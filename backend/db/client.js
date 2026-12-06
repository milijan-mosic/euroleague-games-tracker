import { MongoClient } from "mongodb";

export const client = new MongoClient(process.env.MONGO_URI);
await client.connect();

export const db = client.db(process.env.DB_NAME);
