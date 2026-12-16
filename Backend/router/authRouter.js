import express from "express";
import {
  register,
  login,
  refresh,
  logout,
  me,
  changePassword,
  sendVerification,
  verifyEmail,
  forgotPassword,
  resetPassword,
} from "../Controller/authController.js";
import validate from "../middleware/validate.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { registerSchema, loginSchema } from "../validators/authValidator.js";

const authRouter = express.Router();

authRouter.post("/register", validate(registerSchema), register);
authRouter.post("/login", validate(loginSchema), login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, me);
authRouter.post("/change-password", requireAuth, changePassword);
authRouter.post("/send-verification", requireAuth, sendVerification);
authRouter.post("/verify-email", requireAuth, verifyEmail);
authRouter.post("/forgot-password", forgotPassword);
authRouter.post("/reset-password", resetPassword);

export default authRouter;
