import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { invalidateCachePattern } from "../utils/cache.js";
import { createAndSendNotification } from "../utils/notify.js";

export const createReport = async (req, res, next) => {
  try {
    const reason = typeof req.body.reason === "string" ? req.body.reason.trim() : "";
    const postId = req.body.postId ? Number(req.body.postId) : null;
    const commentId = req.body.commentId ? Number(req.body.commentId) : null;

    if (!reason || reason.length < 3) {
      throw new AppError("Please provide a reason (at least 3 characters)", 400);
    }
    if (!postId && !commentId) {
      throw new AppError("postId or commentId is required", 400);
    }

    let communityId = null;

    if (postId) {
      const post = await db.orm.public.Post.where({ id: postId }).first();
      if (!post) throw new AppError("Post not found", 404);
      communityId = post.communityId ?? null;
    }

    if (commentId) {
      const comment = await db.orm.public.Comment.where({ id: commentId })
        .include("post")
        .first();
      if (!comment) throw new AppError("Comment not found", 404);
      communityId = comment.post?.communityId ?? communityId;
    }

    const report = await db.orm.public.Report.create({
      reason,
      status: "PENDING",
      reporterId: req.user.id,
      communityId,
      postId,
      commentId,
    });

    if (communityId) {
      const mods = await db.orm.public.CommunityMember.where({
        communityId,
      }).all();
      const targets = mods.filter((m) =>
        ["ADMIN", "MODERATOR"].includes(m.role)
      );
      await Promise.all(
        targets.map((m) =>
          createAndSendNotification({
            recipientId: m.userId,
            senderId: req.user.id,
            type: "REPORT",
            postId,
            commentId,
          })
        )
      );
    }

    res.status(201).json({
      message: "Report submitted",
      report,
    });
  } catch (error) {
    next(error);
  }
};

export const getCommunityReports = async (req, res, next) => {
  try {
    const slug = (req.params.slug || "").toLowerCase().trim();
    const community = await db.orm.public.Community.where({ slug }).first();
    if (!community) {
      throw new AppError("Community not found", 404);
    }

    const membership = await db.orm.public.CommunityMember.where({
      communityId: community.id,
      userId: req.user.id,
    }).first();

    if (!membership || !["ADMIN", "MODERATOR"].includes(membership.role)) {
      throw new AppError("Only moderators can view community reports", 403);
    }

    const reports = await db.orm.public.Report.where({
      communityId: community.id,
    })
      .include("reporter")
      .include("post")
      .include("comment")
      .orderBy((r) => r.createdAt.desc())
      .all();

    res.json({
      reports: reports.map((r) => ({
        id: r.id,
        reason: r.reason,
        status: r.status,
        postId: r.postId,
        commentId: r.commentId,
        createdAt: r.createdAt,
        reporter: r.reporter
          ? {
              id: r.reporter.id,
              name: r.reporter.name,
              username: r.reporter.username,
            }
          : null,
        post: r.post
          ? { id: r.post.id, title: r.post.title, body: r.post.body }
          : null,
        comment: r.comment
          ? { id: r.comment.id, body: r.comment.body }
          : null,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const resolveReport = async (req, res, next) => {
  try {
    const reportId = Number(req.params.id);
    const { status, action } = req.body; // status: "RESOLVED" | "DISMISSED", action: "REMOVE_CONTENT" | "NONE"

    if (!["RESOLVED", "DISMISSED"].includes(status)) {
      throw new AppError("Status must be RESOLVED or DISMISSED", 400);
    }

    const report = await db.orm.public.Report.where({ id: reportId }).first();
    if (!report) {
      throw new AppError("Report not found", 404);
    }

    if (report.communityId) {
      const membership = await db.orm.public.CommunityMember.where({
        communityId: report.communityId,
        userId: req.user.id,
      }).first();
      if (!membership || !["ADMIN", "MODERATOR"].includes(membership.role)) {
        throw new AppError("Only moderators can resolve this report", 403);
      }
    }

    const updated = await db.orm.public.Report.where({ id: reportId }).update({
      status,
    });

    if (status === "RESOLVED" && action === "REMOVE_CONTENT") {
      if (report.commentId) {
        await db.orm.public.Comment.where({ id: report.commentId }).delete();
      } else if (report.postId) {
        await db.orm.public.Post.where({ id: report.postId }).delete();
      }
      await invalidateCachePattern("posts:feed:*");
    }

    res.json({
      message: `Report ${status.toLowerCase()}`,
      report: updated,
    });
  } catch (error) {
    next(error);
  }
};
