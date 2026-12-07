import { Router } from "express";
import { db } from "../db/client.js";
import { setSortOrder } from "../utils.js";

const router = Router();
const players = db.collection("players");

const SORTS = {
  lastName: 1,
  number: 1,
  activeSince: -1,
  titles: -1,
  "currentSeasonStats.ppg": -1,
  "currentSeasonStats.pir": -1,
};

// GET /api/players/search?seasonID=&teamID=&position=&countries=&activeSinceFrom=&activeSinceTo=&minPpg= (SEARCH)
router.get("/search", async (req, res) => {
  const filter = {};
  const query = req.query;

  const seasonID = query.seasonID || "";
  if (seasonID) filter.seasonIDs = { $eq: String(seasonID) };

  const teamID = query.teamID || "";
  if (teamID) filter.teamID = { $eq: String(teamID) };

  const position = query.position || "";
  if (position) filter.position = { $eq: String(position) };

  const countries = query.countries || "";
  if (countries)
    filter.nationality = {
      $in: String(countries)
        .split(",")
        .map((c) => c.trim()),
    };

  const activeSince = query.activeSince || 0;
  if (activeSince) filter.activeSince = { $eq: Number(activeSince) };
  else {
    const activeSinceFrom = query.activeSinceFrom || 0;
    const activeSinceTo = query.activeSinceTo || 0;

    if (activeSinceFrom) filter.activeSince = { $gte: Number(activeSinceFrom) };
    if (activeSinceTo) filter.activeSince = { $lte: Number(activeSinceTo) };

    if (activeSinceFrom && activeSinceTo)
      filter.activeSince = {
        $gte: Number(activeSinceFrom),
        $lte: Number(activeSinceTo),
      };
  }

  const minPpg = query.minPpg || 0;
  if (minPpg) filter["currentSeasonStats.ppg"] = { $gte: Number(minPpg) };

  const sortField = Object.hasOwn(SORTS, query.sort) ? query.sort : "lastName";
  const sortOrder = setSortOrder(query.sortOrder);
  const limit = Number(query.limit) || 256;

  const docs = await players
    .find(filter)
    .sort({ [sortField]: sortOrder, _id: -1 })
    .limit(limit)
    .toArray();

  res.json(docs);
});

export default router;
