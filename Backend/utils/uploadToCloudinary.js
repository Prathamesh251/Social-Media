import cloudinary from "../config/cloudinary.js";

/**
 * Uploads an image buffer (from multer memoryStorage) to Cloudinary.
 * @param {Buffer} fileBuffer - The file buffer from req.file.buffer
 * @param {string} folder - Optional Cloudinary folder name
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export function uploadToCloudinary(fileBuffer, folder = "social-media") {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
          duration: result.duration ?? null,
        });
      }
    );

    stream.end(fileBuffer);
  });
}
