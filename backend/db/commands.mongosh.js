// mongosh commands for the 2M23 screenshots: one command = one screenshot.
// Don't load() this file. Paste the commands one at a time and screenshot each result.
//
// Start mongosh from backend/db (the seed reads ../data):
//   cd backend/db
//   mongosh "mongodb://localhost:27017/euroleague" -u admin --authenticationDatabase admin
//
// Run the sections in order. Section 2 adds one game and deletes it again,
// so every later result matches the seed data. If something goes wrong,
// load("seed.mongosh.js") resets everything.
//
// Points (each area is capped at 10):
//   1 + 2  CRUD ................... 10
//   3      Search and filtering ... 10 (14 raw)
//   4      Sorting and counting ... 10 (16 raw)
//   5      Nested documents ....... 10
//   6      Complex queries ........ 10
//          Total .................. 50


// ─── 1. Create the database ───────────────────────────────────────────

// 1.1 Switch to the database
use euroleague

// 1.2 Create 7 collections and insert all documents (createCollection + insertMany)
//     → prints each collection and its count
load("seed.mongosh.js")

// 1.3 The database exists
show dbs

// 1.4 The collections
show collections

// 1.5 At least 5 collections with at least 5 documents
//     → teams 20, arenas 18, coaches 20, players 5, games 150 (leagues 1, seasons 1)
db.getCollectionNames().map((name) => ({ name, count: db[name].countDocuments() }))


// ─── 2. CRUD ──────────────────────────────────────────────────────────

// 2.1 Create: a new round-16 game, 0:0 (same as POST /api/games)
db.games.insertOne({ seasonID: "E2026", round: 16, date: ISODate("2026-12-10T19:00:00Z"), phase: 1, homeTeamID: "PAR", awayTeamID: "RMA", score: { home: 0, away: 0 } })

// 2.2 Read: the game we just created
db.games.findOne({ round: 16, homeTeamID: "PAR" })

// 2.3 Update with $set: final score, written into the nested score document (same as PATCH /api/games/:id)
db.games.updateOne({ round: 16, homeTeamID: "PAR" }, { $set: { phase: 4, "score.home": 88, "score.away": 81 } })

// 2.4 Update with $inc: add 3 points to the home team → 91:81
db.games.updateOne({ round: 16, homeTeamID: "PAR" }, { $inc: { "score.home": 3 } })

// 2.5 Read again: shows both updates
db.games.findOne({ round: 16, homeTeamID: "PAR" })

// 2.6 Delete (same as DELETE /api/games/:id)
db.games.deleteOne({ round: 16, homeTeamID: "PAR" })

// 2.7 Proof it's gone → 0
db.games.countDocuments({ round: 16 })


// ─── 3. Search and filtering ──────────────────────────────────────────

// 3.1 find() with one criterion → Crvena zvezda, Partizan
db.teams.find({ country: "Serbia" })

// 3.2 find() with several criteria → Real Madrid vs FC Barcelona, round 15
db.games.find({ seasonID: "E2026", round: 15, homeTeamID: "RMA" })

// 3.3 findOne() with one criterion (same as GET by id) → Partizan
db.teams.findOne({ _id: "PAR" })

// 3.4 find() without a filter, showing only some fields → all 20 teams, name and city only
db.teams.find({}, { name: 1, city: 1, _id: 0 })

// 3.5 find() with operators: logical $or + comparison $gte
//     → 4 games where either team scored 115 or more
db.games.find({ $or: [{ "score.home": { $gte: 115 } }, { "score.away": { $gte: 115 } }] }, { round: 1, homeTeamID: 1, awayTeamID: 1, score: 1, _id: 0 })


// ─── 4. Sorting and counting ──────────────────────────────────────────
// count() is deprecated: mongosh prints a warning but still runs it.
// countDocuments() is the current method.

// 4.1 Count without criteria → 150
db.games.countDocuments()

// 4.2 Count with criteria: games that went to overtime → 9
db.games.countDocuments({ phase: 5 })

// 4.3 limit() combined with sort() and a projection: top 3 scorers
//     → Vezenkov 19.2, Shorts 16.6, Bryant 14.5
db.players.find({}, { lastName: 1, "currentSeasonStats.ppg": 1, _id: 0 }).sort({ "currentSeasonStats.ppg": -1 }).limit(3)

// 4.4 Sort text, ascending → Anadolu Efes ... Žalgiris
db.teams.find({}, { name: 1, _id: 0 }).sort({ name: 1 })

// 4.5 Sort text, descending → Žalgiris ... Anadolu Efes
db.teams.find({}, { name: 1, _id: 0 }).sort({ name: -1 })

// 4.6 Sort numbers, ascending → Palau Blaugrana (7585) first
db.arenas.find({}, { name: 1, capacity: 1, _id: 0 }).sort({ capacity: 1 })

// 4.7 Sort numbers, descending → Belgrade Arena (18386) first
db.arenas.find({}, { name: 1, capacity: 1, _id: 0 }).sort({ capacity: -1 })


// ─── 5. Nested documents ──────────────────────────────────────────────

// 5.1 games.score
db.games.findOne({}, { homeTeamID: 1, awayTeamID: 1, score: 1, _id: 0 })

// 5.2 teams.currentSeasonStats
db.teams.findOne({ _id: "PAR" }, { name: 1, currentSeasonStats: 1, _id: 0 })

// 5.3 players.currentSeasonStats
db.players.findOne({}, { lastName: 1, currentSeasonStats: 1, _id: 0 })

// 5.4 arenas.address
db.arenas.findOne({}, { name: 1, address: 1, _id: 0 })

// 5.5 coaches.career
db.coaches.findOne({}, { lastName: 1, career: 1, _id: 0 })

// 5.6 seasons.finalFour (a sixth one, spare)
db.seasons.findOne({}, { name: 1, finalFour: 1, _id: 0 })

// 5.7 Searching inside a nested document (dot notation) → 4 arenas in Spain
db.arenas.find({ "address.country": "Spain" }, { name: 1, address: 1, _id: 0 })

// 5.8 Comparison on a nested field → coaches with at least 2 titles: Laso, Itoudis, Bartzokas, Obradović
db.coaches.find({ "career.coachTitles": { $gte: 2 } }, { lastName: 1, career: 1, _id: 0 })


// ─── 6. Complex queries (operators combined with other methods) ───────
// Each one is the query a search route builds.

// 6.1 GET /api/games/search?seasonID=E2026&roundFrom=6&roundTo=12&homeTeamID=PAR&sort=round&sortOrder=desc
//     $eq + $gte/$lte + sort → Partizan's home games in rounds 12, 11, 10, 7
db.games.find({ seasonID: { $eq: "E2026" }, round: { $gte: 6, $lte: 12 }, homeTeamID: { $eq: "PAR" } }).sort({ round: -1, _id: -1 })

// 6.2 GET /api/teams/search?country=Turkey&foundedTo=1949&sort=founded
//     $eq + $lte + sort → Fenerbahçe (1913), Beşiktaş (1933)
db.teams.find({ country: { $eq: "Turkey" }, founded: { $lte: 1949 } }).sort({ founded: 1, _id: -1 })

// 6.3 GET /api/arenas/search?country=Spain&capacityFrom=15000&sort=capacity&sortOrder=desc
//     nested $eq + $gte + sort → Roig Arena, Buesa Arena, Movistar Arena
db.arenas.find({ "address.country": { $eq: "Spain" }, capacity: { $gte: 15000 } }).sort({ capacity: -1, _id: -1 })

// 6.4 GET /api/coaches/search?nationality=Spain&coachStartYearFrom=2010&coachStartYearTo=2020&sort=career.coachStartYear&sortOrder=desc
//     $eq + nested $gte/$lte + sort → Mumbrú (2019), Peñarroya (2014), Navarro (2014)
db.coaches.find({ nationality: { $eq: "Spain" }, "career.coachStartYear": { $gte: 2010, $lte: 2020 } }).sort({ "career.coachStartYear": -1, _id: -1 })

// 6.5 GET /api/players/search?countries=USA,France&minPpg=14&sort=currentSeasonStats.ppg&sortOrder=desc
//     $in + nested $gte + sort → Shorts (16.6), Bryant (14.5)
db.players.find({ nationality: { $in: ["USA", "France"] }, "currentSeasonStats.ppg": { $gte: 14 } }).sort({ "currentSeasonStats.ppg": -1, _id: -1 })


// ─── Bonus: what the Android app calls (GET /api/games) ───────────────
// findOne() for the current season inside find() + sort() + limit() → the 10 newest games
db.games.find({ seasonID: db.seasons.findOne({ isCurrent: true })._id }).sort({ date: -1, _id: -1 }).limit(10)