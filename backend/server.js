import express from "express";
import { client } from "./db/client.js";
import { db } from "./db/client.js";
import { seed } from "./db/seed-node.js";
import { getEnvVar } from "./utils.js";
import gamesRouter from "./routes/games.js";
import teamsRouter from "./routes/teams.js";
import arenasRouter from "./routes/arenas.js";
import coachesRouter from "./routes/coaches.js";
import playersRouter from "./routes/players.js";

const app = express();
app.use(express.json());

const port = getEnvVar("PORT");
const PREFIX = "/api";

app.get(PREFIX + "/", (req, res) => {
  res.send({ message: "Hello World!" });
});
app.post(PREFIX + "/seed", async (req, res) => res.json(await seed(db)));
app.use(PREFIX + "/games", gamesRouter);
app.use(PREFIX + "/teams", teamsRouter);
app.use(PREFIX + "/arenas", arenasRouter);
app.use(PREFIX + "/coaches", coachesRouter);
app.use(PREFIX + "/players", playersRouter);

app.use((req, res) => res.status(404).json({ error: "Not found" }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const server = app.listen(port, () =>
  console.log(`API on http://localhost:${port}`),
);

const shutdown = async () => {
  server.close();
  await client.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
