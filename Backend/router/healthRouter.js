const express = require("express");
const healthController = require("../Controller/healthController");

const healthRouter = express.Router();

healthRouter.get("/", healthController.getLiveness);
healthRouter.get("/ready", healthController.getReadiness);

module.exports = healthRouter;
