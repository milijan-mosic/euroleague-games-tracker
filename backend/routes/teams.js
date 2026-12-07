import { Router } from "express";
import { db } from "../db/client.js";
import { toId, setSortOrder } from "../utils.js";

const router = Router();
const teams = db.collection("teams");

const SORTS = {
  round: -1,
  date: -1,
  phase: -1,
  homeTeamID: 1,
  awayTeamID: 1,
};

// GET /api/admin/team?country=&city=&titles (SEARCH)
router.get("/search", async (req, res) => {
  const filter = {};
  const query = req.query;

  const seasonID = query.seasonID || "";
  if (seasonID) filter.seasonIDs = { $exists: String(seasonID) };

  const city = query.city || "";
  if (city) filter.city = { $eq: String(city) };
  const country = query.country || 0;
  if (country) filter.country = { $eq: String(country) };

  const founded = query.founded || 0;
  if (founded) filter.founded = { $eq: Number(founded) };
  else {
    const foundedFrom = query.foundedFrom || 0;
    const foundedTo = query.foundedTo || 0;

    if (foundedFrom) filter.founded = { $gte: Number(foundedFrom) };
    if (foundedTo) filter.founded = { $lte: Number(foundedTo) };

    if (foundedFrom && foundedTo)
      filter.founded = { $gte: Number(foundedFrom), $lte: Number(foundedTo) };
  }

  const titles = query.titles || 0;
  if (titles) filter.titles = { $eq: Number(titles) };

  const sortField = Object.hasOwn(SORTS, query.sort) ? query.sort : "name";
  const sortOrder = setSortOrder(query.sortOrder);
  const limit = Number(query.limit) || 256;

  const docs = await teams
    .find(filter)
    .sort({ [sortField]: sortOrder, _id: -1 })
    .limit(limit)
    .toArray();

  res.json(docs);
});

export default router;
