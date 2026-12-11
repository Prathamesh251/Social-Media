import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";

export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await db.orm.public.Notification.where({
      recipientId: req.user.id,
    })
      .include("sender")
      .include("post")
      .include("comment")
      .orderBy((n) => n.createdAt.desc())
      .all();

    const formatted = notifications.map((n) => ({
      id: n.id,
      type: n.type,
      isRead: n.isRead,
      postId: n.postId,
      post: n.post ? { id: n.post.id, title: n.post.title } : null,
      commentId: n.commentId,
      comment: n.comment ? { id: n.comment.id, body: n.comment.body } : null,
      createdAt: n.createdAt,
      sender: n.sender
        ? {
            id: n.sender.id,
            username: n.sender.username,
            name: n.sender.name,
          }
        : null,
    }));

    const unreadCount = formatted.filter((n) => !n.isRead).length;

    res.json({
      notifications: formatted,
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Notification not found", 404);
    }

    const existing = await db.orm.public.Notification.where({ id }).first();
    if (!existing || existing.recipientId !== req.user.id) {
      throw new AppError("Notification not found", 404);
    }

    const updated = await db.orm.public.Notification.where({ id }).update({
      isRead: true,
    });

    res.json({
      message: "Notification marked as read",
      notification: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const unread = await db.orm.public.Notification.where({
      recipientId: req.user.id,
      isRead: false,
    }).all();

    await Promise.all(
      unread.map((n) =>
        db.orm.public.Notification.where({ id: n.id }).update({
          isRead: true,
        })
      )
    );

    res.json({
      message: "All notifications marked as read",
    });
  } catch (error) {
    next(error);
  }
};
