import express from "express";
import { getLiveness, getReadiness } from "../Controller/healthController.js";

const healthRouter = express.Router();

healthRouter.get("/", getLiveness);
healthRouter.get("/ready", getReadiness);

export default healthRouter;
