import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db/client.js";

const router = Router();
const players = db.collection("players");

const toId = (id) => (ObjectId.isValid(id) ? new ObjectId(id) : null);
const SORTS = { name: { lastName: 1 }, ppg: { "stats.ppg": -1 } };
const EDITABLE = ["firstName", "lastName", "position"];

// GET /api/players?position=Guard&minPpg=15&sort=ppg&limit=10
router.get("/", async (req, res) => {
  const filter = {};
  if (req.query.position) filter.position = String(req.query.position);
  if (req.query.minPpg)
    filter["stats.ppg"] = { $gte: Number(req.query.minPpg) };

  const docs = await players
    .find(filter)
    .sort(
      Object.hasOwn(SORTS, req.query.sort) ? SORTS[req.query.sort] : SORTS.name,
    )
    .limit(Math.min(Number(req.query.limit) || 20, 100))
    .toArray();

  res.json(docs);
});

// GET /api/players/:id
router.get("/:id", async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(400).json({ error: "Invalid id" });

  const doc = await players.findOne({ _id });
  if (!doc) return res.status(404).json({ error: "Not found" });
  res.json(doc);
});

// POST /api/players
router.post("/", async (req, res) => {
  const { firstName, lastName, position, stats } = req.body ?? {};
  if (!lastName) return res.status(400).json({ error: "lastName is required" });

  const doc = { firstName, lastName, position, stats, createdAt: new Date() };
  const { insertedId } = await players.insertOne(doc);
  res.status(201).json({ ...doc, _id: insertedId });
});

// PATCH /api/players/:id
router.patch("/:id", async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(400).json({ error: "Invalid id" });

  const changes = {};
  for (const key of EDITABLE) {
    if (req.body?.[key] !== undefined) changes[key] = req.body[key];
  }
  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }

  const result = await players.updateOne({ _id }, { $set: changes });
  if (result.matchedCount === 0)
    return res.status(404).json({ error: "Not found" });
  res.json({ modified: result.modifiedCount });
});

// DELETE /api/players/:id
router.delete("/:id", async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(400).json({ error: "Invalid id" });

  const result = await players.deleteOne({ _id });
  if (result.deletedCount === 0)
    return res.status(404).json({ error: "Not found" });
  res.status(204).end();
});

export default router;
