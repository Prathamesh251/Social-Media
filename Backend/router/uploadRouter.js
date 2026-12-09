import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { uploadToCloudinary } from "../utils/uploadToCloudinary.js";
import AppError from "../utils/AppError.js";

const uploadRouter = express.Router();

uploadRouter.post(
  "/",
  requireAuth,
  upload.single("image"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError("Please provide an image file", 400);
      }

      const result = await uploadToCloudinary(req.file.buffer, "social-media");

      res.status(201).json({
        message: "Image uploaded successfully",
        url: result.url,
        publicId: result.publicId,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default uploadRouter;
