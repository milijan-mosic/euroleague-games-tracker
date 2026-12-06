import express from "express";
import { client } from "./db/client.js";
import gamesRouter from "./routes/games.js";

const app = express();
const port = process.env.PORT ?? 3000;
const PREFIX = "/api";

app.use(express.json());

app.get(PREFIX + "/", (req, res) => {
  res.send({ message: "Hello World!" });
});
app.use("/api/games", gamesRouter);

app.use((req, res) => res.status(404).json({ error: "Not found" }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const server = app.listen(port, () =>
  console.log(`API on http://localhost:${port}`),
);

process.on("SIGINT", async () => {
  server.close();
  await client.close();
  process.exit(0);
});
