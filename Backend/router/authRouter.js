import express from "express";
import {
  register,
  login,
  refresh,
  logout,
  me,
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

export default authRouter;
