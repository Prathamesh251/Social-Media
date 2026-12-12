import express from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import cloudinary from "../config/cloudinary.js";
import { uploadToCloudinary } from "../utils/uploadToCloudinary.js";
import AppError from "../utils/AppError.js";

const uploadRouter = express.Router();

const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3 MB
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_VIDEO_BYTES = 80 * 1024 * 1024; // 80 MB
const MAX_VIDEO_DURATION_SECONDS = 60; // 60 sec

function validateSingleMediaFile(file, { isAvatar = false } = {}) {
  if (isAvatar) {
    if (!file.mimetype.startsWith("image/")) {
      throw new AppError("Profile picture must be an image file", 400);
    }
    if (file.size > MAX_AVATAR_BYTES) {
      throw new AppError("Profile picture must be 3 MB or smaller", 400);
    }
    return;
  }

  if (file.mimetype.startsWith("image/") && file.size > MAX_IMAGE_BYTES) {
    throw new AppError("Images must be 8 MB or smaller", 400);
  }
  if (file.mimetype.startsWith("video/") && file.size > MAX_VIDEO_BYTES) {
    throw new AppError("Videos must be 80 MB or smaller", 400);
  }
}

async function cleanupUploadedAssets(results) {
  await Promise.allSettled(
    results.map((r) =>
      cloudinary.uploader.destroy(r.publicId, {
        resource_type: r.resourceType || "image",
      })
    )
  );
}

uploadRouter.post(
  "/avatar",
  requireAuth,
  upload.single("image"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError("Please provide a profile picture file", 400);
      }
      validateSingleMediaFile(req.file, { isAvatar: true });

      const result = await uploadToCloudinary(
        req.file.buffer,
        "social-media/avatars"
      );

      res.status(201).json({
        message: "Profile picture uploaded successfully",
        url: result.url,
        publicId: result.publicId,
      });
    } catch (error) {
      next(error);
    }
  }
);

uploadRouter.post(
  "/",
  requireAuth,
  upload.single("image"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError("Please provide an image file", 400);
      }

      const isAvatar = req.query.type === "avatar";
      validateSingleMediaFile(req.file, { isAvatar });

      const result = await uploadToCloudinary(req.file.buffer, "social-media");

      if (
        result.resourceType === "video" &&
        result.duration !== null &&
        result.duration > MAX_VIDEO_DURATION_SECONDS
      ) {
        await cleanupUploadedAssets([result]);
        throw new AppError("Videos must be 60 seconds or shorter", 400);
      }

      res.status(201).json({
        message: "Media uploaded successfully",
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
        validateSingleMediaFile(file);
      }

      const results = await Promise.all(
        req.files.map((file) =>
          uploadToCloudinary(file.buffer, "social-media")
        )
      );

      const overLimitVideo = results.find(
        (r) =>
          r.resourceType === "video" &&
          r.duration !== null &&
          r.duration > MAX_VIDEO_DURATION_SECONDS
      );

      if (overLimitVideo) {
        await cleanupUploadedAssets(results);
        throw new AppError("Videos must be 60 seconds or shorter", 400);
      }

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
