const cors = require("cors");
const express = require("express");
const healthRoutes = require("./routes/healthRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/health", healthRoutes);

module.exports = app;
