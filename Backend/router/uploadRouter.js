import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { uploadToCloudinary } from "../utils/uploadToCloudinary.js";
import AppError from "../utils/AppError.js";

const uploadRouter = express.Router();

const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB

uploadRouter.post(
  "/",
  requireAuth,
  upload.single("image"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError("Please provide an image file", 400);
      }
      if (req.file.mimetype.startsWith("image/") && req.file.size > MAX_IMAGE_BYTES) {
        throw new AppError("Images must be 25 MB or smaller", 400);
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

uploadRouter.post(
  "/multiple",
  requireAuth,
  upload.array("media", 35),
  async (req, res, next) => {
    try {
      if (!req.files || req.files.length === 0) {
        throw new AppError("Please provide at least one media file", 400);
      }

      for (const file of req.files) {
        if (file.mimetype.startsWith("image/") && file.size > MAX_IMAGE_BYTES) {
          throw new AppError("Images must be 25 MB or smaller", 400);
        }
      }

      const results = await Promise.all(
        req.files.map((file) =>
          uploadToCloudinary(file.buffer, "social-media")
        )
      );

      res.status(201).json({
        message: "Media uploaded successfully",
        urls: results.map((r) => r.url),
        files: results,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default uploadRouter;
