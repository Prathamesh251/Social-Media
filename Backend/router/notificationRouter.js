import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../Controller/notificationController.js";

const notificationRouter = express.Router();

notificationRouter.use(requireAuth);

notificationRouter.get("/", getNotifications);
notificationRouter.patch("/read-all", markAllNotificationsRead);
notificationRouter.patch("/:id/read", markNotificationRead);

export default notificationRouter;
