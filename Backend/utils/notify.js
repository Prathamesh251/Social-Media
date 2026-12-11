import { db } from "../src/prisma/db.js";
import { emitToUser } from "../config/socket.js";

/**
 * Persists a notification in PostgreSQL and emits it in real time via Socket.IO.
 * Skips if the sender and recipient are the same user.
 */
export async function createAndSendNotification({
  recipientId,
  senderId,
  type,
  postId = null,
  commentId = null,
}) {
  if (!recipientId || !senderId || recipientId === senderId) {
    return null;
  }

  const created = await db.orm.public.Notification.create({
    recipientId,
    senderId,
    type,
    postId,
    commentId,
  });

  const sender = await db.orm.public.User.where({ id: senderId }).first();
  const post = postId
    ? await db.orm.public.Post.where({ id: postId }).first()
    : null;
  const comment = commentId
    ? await db.orm.public.Comment.where({ id: commentId }).first()
    : null;

  const payload = {
    id: created.id,
    type: created.type,
    isRead: created.isRead,
    postId: created.postId,
    post: post ? { id: post.id, title: post.title } : null,
    commentId: created.commentId,
    comment: comment ? { id: comment.id, body: comment.body } : null,
    createdAt: created.createdAt,
    sender: sender
      ? {
          id: sender.id,
          username: sender.username,
          name: sender.name,
        }
      : null,
  };

  emitToUser(recipientId, "notification:new", payload);

  return payload;
}
