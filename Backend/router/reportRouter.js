import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  createReport,
  getCommunityReports,
  resolveReport,
} from "../Controller/reportController.js";

const reportRouter = express.Router();

reportRouter.use(requireAuth);

reportRouter.post("/", createReport);
reportRouter.get("/community/:slug", getCommunityReports);
reportRouter.patch("/:id", resolveReport);

export default reportRouter;
