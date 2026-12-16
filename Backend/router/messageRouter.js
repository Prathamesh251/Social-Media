import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getConversations,
  startOrGetConversation,
  getMessages,
  sendMessage,
  deleteMessage,
} from "../Controller/messageController.js";

const messageRouter = express.Router();

messageRouter.use(requireAuth);

messageRouter.get("/", getConversations);
messageRouter.post("/", startOrGetConversation);
messageRouter.get("/:id/messages", getMessages);
messageRouter.post("/:id/messages", sendMessage);
messageRouter.delete("/:id/messages/:messageId", deleteMessage);

export default messageRouter;
