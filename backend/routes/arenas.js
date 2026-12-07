import { Router } from "express";
import { db } from "../db/client.js";
import { toId, setSortOrder } from "../utils.js";

const router = Router();
const arenas = db.collection("arenas");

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

  const teamID = query.teamID || "";
  if (teamID) filter.teamID = { $eq: String(teamID) };

  const city = query.city || "";
  if (city) filter["address.city"] = { $eq: String(city) };
  const country = query.country || 0;
  if (country) filter["address.country"] = { $eq: String(country) };

  const capacity = query.capacity || 0;
  if (capacity) filter.capacity = { $eq: Number(capacity) };
  else {
    const capacityFrom = query.capacityFrom || 0;
    const capacityTo = query.capacityTo || 0;

    if (capacityFrom) filter.capacity = { $gte: Number(capacityFrom) };
    if (capacityTo) filter.capacity = { $lte: Number(capacityTo) };

    if (capacityFrom && capacityTo)
      filter.capacity = {
        $gte: Number(capacityFrom),
        $lte: Number(capacityTo),
      };
  }

  const opened = query.opened || 0;
  if (opened) filter.opened = { $eq: Number(opened) };

  const sortField = Object.hasOwn(SORTS, query.sort) ? query.sort : "name";
  const sortOrder = setSortOrder(query.sortOrder);
  const limit = Number(query.limit) || 256;

  const docs = await arenas
    .find(filter)
    .sort({ [sortField]: sortOrder, _id: -1 })
    .limit(limit)
    .toArray();

  res.json(docs);
});

export default router;
