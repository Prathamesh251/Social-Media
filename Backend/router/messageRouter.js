import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getConversations,
  startOrGetConversation,
  getMessages,
  sendMessage,
} from "../Controller/messageController.js";

const messageRouter = express.Router();

messageRouter.use(requireAuth);

messageRouter.get("/", getConversations);
messageRouter.post("/", startOrGetConversation);
messageRouter.get("/:id/messages", getMessages);
messageRouter.post("/:id/messages", sendMessage);

export default messageRouter;
