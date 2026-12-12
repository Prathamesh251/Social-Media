import { z } from "zod";

const reactionsSchema = z.object({
  likes: z.number().int().min(0).default(0),
  dislikes: z.number().int().min(0).default(0),
});

export const createPostSchema = z
  .object({
    title: z
      .string({ required_error: "Title is required" })
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(140, "Title must be at most 140 characters"),
    body: z
      .string()
      .trim()
      .max(2000, "Body must be at most 2000 characters")
      .optional()
      .default(""),
    userId: z.union([z.string(), z.number()]).optional(),
    imageUrl: z.string().url().nullable().optional(),
    mediaUrls: z.array(z.string().url()).optional(),
    communityId: z.number().int().positive().nullable().optional(),
    tags: z.array(z.string().trim().min(1)).optional(),
    reactions: reactionsSchema.optional(),
    views: z.number().int().min(0).optional(),
  })
  .refine(
    (data) =>
      Boolean(data.imageUrl) ||
      (Array.isArray(data.mediaUrls) && data.mediaUrls.length > 0) ||
      (data.body && data.body.length >= 1),
    {
      message: "Description is required when no media is uploaded",
      path: ["body"],
    }
  );

export const updatePostSchema = z
  .object({
    imageUrl: z.string().url().nullable().optional(),
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(140, "Title must be at most 140 characters")
      .optional(),
    body: z
      .string()
      .trim()
      .min(10, "Body must be at least 10 characters")
      .max(2000, "Body must be at most 2000 characters")
      .optional(),
    tags: z.array(z.string().trim().min(1)).optional(),
    reactions: reactionsSchema.optional(),
    views: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const updatePostStatsSchema = z
  .object({
    reactions: reactionsSchema.optional(),
    views: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one stat field must be provided",
  });

export const reactPostSchema = z.object({
  type: z.enum(["LIKE", "DISLIKE"]),
});

export const addCommentSchema = z.object({
  body: z
    .string({ required_error: "Comment body is required" })
    .trim()
    .min(1, "Comment body is required")
    .max(1000, "Comment must be at most 1000 characters"),
  user: z
    .object({
      id: z.union([z.string(), z.number()]).optional(),
      username: z.string().trim().optional(),
      name: z.string().trim().optional(),
      fullName: z.string().trim().optional(),
    })
    .optional(),
});
