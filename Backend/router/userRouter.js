import express from "express";
import {
  followUser,
  getProfileByUsername,
  unfollowUser,
  updateMyProfile,
} from "../Controller/userController.js";
import { optionalAuth, requireAuth } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import { updateProfileSchema } from "../validators/userValidator.js";

const userRouter = express.Router();

userRouter.patch(
  "/me",
  requireAuth,
  validate(updateProfileSchema),
  updateMyProfile
);
userRouter.get("/:username", optionalAuth, getProfileByUsername);
userRouter.post("/:id/follow", requireAuth, followUser);
userRouter.delete("/:id/follow", requireAuth, unfollowUser);

export default userRouter;
