import express from "express";
import {
  blockUserHandler,
  followUser,
  getBlockedUsers,
  getFollowers,
  getFollowing,
  getMyActivity,
  getMySettings,
  getProfileByUsername,
  searchUsers,
  unblockUserHandler,
  unfollowUser,
  updateMyProfile,
  updateMySettings,
} from "../Controller/userController.js";
import { optionalAuth, requireAuth } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import { updateProfileSchema } from "../validators/userValidator.js";

const userRouter = express.Router();

userRouter.get("/search", optionalAuth, searchUsers);
userRouter.get("/me/activity", requireAuth, getMyActivity);
userRouter.get("/me/settings", requireAuth, getMySettings);
userRouter.patch("/me/settings", requireAuth, updateMySettings);
userRouter.get("/me/blocked", requireAuth, getBlockedUsers);
userRouter.patch(
  "/me",
  requireAuth,
  validate(updateProfileSchema),
  updateMyProfile
);
userRouter.get("/:username/followers", optionalAuth, getFollowers);
userRouter.get("/:username/following", optionalAuth, getFollowing);
userRouter.get("/:username", optionalAuth, getProfileByUsername);
userRouter.post("/:id/follow", requireAuth, followUser);
userRouter.delete("/:id/follow", requireAuth, unfollowUser);
userRouter.post("/:id/block", requireAuth, blockUserHandler);
userRouter.delete("/:id/block", requireAuth, unblockUserHandler);

export default userRouter;
