import express from "express";
import { optionalAuth, requireAuth } from "../middleware/authMiddleware.js";
import {
  createCommunity,
  getCommunities,
  getCommunityBySlug,
  updateCommunity,
  joinCommunity,
  leaveCommunity,
  getCommunityPosts,
  togglePinPost,
  moderateDeletePost,
  getCommunityMembers,
  updateMemberRole,
  removeMember,
} from "../Controller/communityController.js";

const communityRouter = express.Router();

communityRouter.get("/", optionalAuth, getCommunities);
communityRouter.get("/:slug", optionalAuth, getCommunityBySlug);
communityRouter.get("/:slug/posts", optionalAuth, getCommunityPosts);
communityRouter.get("/:slug/members", optionalAuth, getCommunityMembers);
communityRouter.post("/", requireAuth, createCommunity);
communityRouter.patch("/:slug", requireAuth, updateCommunity);
communityRouter.post("/:slug/join", requireAuth, joinCommunity);
communityRouter.delete("/:slug/leave", requireAuth, leaveCommunity);
communityRouter.patch("/:slug/posts/:postId/pin", requireAuth, togglePinPost);
communityRouter.delete("/:slug/posts/:postId", requireAuth, moderateDeletePost);
communityRouter.patch("/:slug/members/:userId", requireAuth, updateMemberRole);
communityRouter.delete("/:slug/members/:userId", requireAuth, removeMember);

export default communityRouter;
