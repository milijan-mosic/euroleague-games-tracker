import { Router } from "express";
import { db } from "../db/client.js";
import { setSortOrder } from "../utils.js";

const router = Router();
const coaches = db.collection("coaches");

const SORTS = {
  lastName: 1,
  nationality: 1,
  "career.coachStartYear": -1,
  "career.coachTitles": -1,
};

// GET /api/coaches/search?teamID=&nationality=&coachStartYearFrom=&coachStartYearTo=&minCoachTitles= (SEARCH)
router.get("/search", async (req, res) => {
  const filter = {};
  const query = req.query;

  const teamID = query.teamID || "";
  if (teamID) filter.teamID = { $eq: String(teamID) };

  const nationality = query.nationality || "";
  if (nationality) filter.nationality = { $eq: String(nationality) };

  const coachStartYear = query.coachStartYear || 0;
  if (coachStartYear)
    filter["career.coachStartYear"] = { $eq: Number(coachStartYear) };
  else {
    const coachStartYearFrom = query.coachStartYearFrom || 0;
    const coachStartYearTo = query.coachStartYearTo || 0;

    if (coachStartYearFrom)
      filter["career.coachStartYear"] = { $gte: Number(coachStartYearFrom) };
    if (coachStartYearTo)
      filter["career.coachStartYear"] = { $lte: Number(coachStartYearTo) };

    if (coachStartYearFrom && coachStartYearTo)
      filter["career.coachStartYear"] = {
        $gte: Number(coachStartYearFrom),
        $lte: Number(coachStartYearTo),
      };
  }

  const minCoachTitles = query.minCoachTitles || 0;
  if (minCoachTitles)
    filter["career.coachTitles"] = { $gte: Number(minCoachTitles) };

  const sortField = Object.hasOwn(SORTS, query.sort) ? query.sort : "lastName";
  const sortOrder = setSortOrder(query.sortOrder);
  const limit = Number(query.limit) || 256;

  const docs = await coaches
    .find(filter)
    .sort({ [sortField]: sortOrder, _id: -1 })
    .limit(limit)
    .toArray();

  res.json(docs);
});

export default router;
