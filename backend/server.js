const express = require("express");
const app = express();
const port = 3000;

const PREFIX = "/api";

app.get(PREFIX + "/", (req, res) => {
  res.send({ message: "Hello World!" });
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
