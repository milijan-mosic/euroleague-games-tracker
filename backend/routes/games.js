import { Router } from "express";
import { db } from "../db/client.js";
import { toId, setSortOrder } from "../utils.js";

const router = Router();
const games = db.collection("games");

const SORTS = {
  round: -1,
  date: -1,
  phase: -1,
  homeTeamID: 1,
  awayTeamID: 1,
};
const EDITABLE = ["phase", "score.home", "score.away"];

// DEBUG
router.get("/debug", async (req, res) => {
  res.json({
    db: games.dbName,
    collection: games.collectionName,
    count: await games.countDocuments(),
  });
});

// PUBLIC GAMES FOR ANDROID APP
router.get("/", async (req, res) => {
  const season = await db.collection("seasons").findOne({ isCurrent: true });
  if (!season) return res.status(404).json({ error: "No current season" });

  const docs = await games
    .find({ seasonID: season._id })
    .sort({ date: -1, _id: -1 })
    .limit(10)
    .toArray();

  res.json(docs);
});

// COUNT ALL GAMES
router.get("/count", async (req, res) => {
  const season = await db.collection("seasons").findOne({ isCurrent: true });
  if (!season) return res.status(404).json({ error: "No current season" });

  const docsNumber = await games.countDocuments({ seasonID: season._id });

  res.json({ gamesNumber: docsNumber });
});

// SEARCH
router.get("/search", async (req, res) => {
  const filter = {};
  const query = req.query;

  const seasonID = query.seasonID || "";
  if (seasonID) filter.seasonID = { $eq: String(seasonID) };

  const round = query.round || 0;
  if (round) filter.round = { $eq: Number(round) };
  else {
    const roundFrom = query.roundFrom || 0;
    const roundTo = query.roundTo || 0;

    if (roundFrom) filter.round = { $gte: Number(roundFrom) };
    if (roundTo) filter.round = { $lte: Number(roundTo) };

    if (roundFrom && roundTo)
      filter.round = { $gte: Number(roundFrom), $lte: Number(roundTo) };
  }

  const phase = query.phase || 0;
  if (phase) filter.phase = { $eq: Number(phase) };

  const homeTeamID = query.homeTeamID || "";
  if (homeTeamID) filter.homeTeamID = { $eq: String(homeTeamID) };
  else {
    const awayTeamID = query.awayTeamID || "";
    if (awayTeamID) filter.awayTeamID = { $eq: String(awayTeamID) };
  }

  const homeTeamScore = query.homeTeamScore || 0;
  if (homeTeamScore) filter["score.home"] = { $gte: Number(homeTeamScore) };
  else {
    const awayTeamScore = query.awayTeamScore || 0;
    if (awayTeamScore) filter["score.away"] = { $gte: Number(awayTeamScore) };
  }

  const sortField = Object.hasOwn(SORTS, query.sort) ? query.sort : "round";
  const sortOrder = setSortOrder(query.sortOrder);
  const limit = Number(query.limit) || 256;

  const docs = await games
    .find(filter)
    .sort({ [sortField]: sortOrder, _id: -1 })
    .limit(limit)
    .toArray();

  res.json(docs);
});

// GET /api/games/:id
router.get("/:id", async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(400).json({ error: "Invalid ID" });

  const doc = await games.findOne({ _id });
  if (!doc) return res.status(404).json({ error: "Not found" });

  res.json(doc);
});

// POST /api/games
router.post("/", async (req, res) => {
  const { seasonID, round, date, phase, homeTeamID, awayTeamID } =
    req.body ?? {};

  if (!seasonID) return res.status(400).json({ error: "seasonID is required" });
  if (!round) return res.status(400).json({ error: "round is required" });
  if (!date) return res.status(400).json({ error: "date is required" });
  if (!phase) return res.status(400).json({ error: "phase is required" });
  if (!homeTeamID)
    return res.status(400).json({ error: "homeTeamID is required" });
  if (!awayTeamID)
    return res.status(400).json({ error: "awayTeamID is required" });

  const doc = {
    seasonID,
    round: Number(round),
    date: new Date(date),
    phase: Number(phase),
    homeTeamID,
    awayTeamID,
    score: { home: 0, away: 0 },
  };

  if (Number.isNaN(doc.date.getTime()))
    return res.status(400).json({ error: "Invalid date" });

  const { insertedId } = await games.insertOne(doc);
  res.status(201).json({ ...doc, _id: insertedId });
});

// PATCH /api/games/:id
router.patch("/:id", async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(400).json({ error: "Invalid ID" });

  const changes = {};
  for (const key of EDITABLE) {
    if (req.body?.[key] !== undefined) changes[key] = req.body[key];
  }
  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }

  const result = await games.updateOne({ _id }, { $set: changes });
  if (result.matchedCount === 0)
    return res.status(404).json({ error: "Not found" });
  res.json({ modified: result.modifiedCount });
});

// DELETE /api/games/:id
router.delete("/:id", async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(400).json({ error: "Invalid ID" });

  const result = await games.deleteOne({ _id });
  if (result.deletedCount === 0)
    return res.status(404).json({ error: "Not found" });
  res.status(204).end();
});

export default router;
