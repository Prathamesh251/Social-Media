import { db } from "../src/prisma/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { emitToUser } from "../config/socket.js";

const formatUser = (u) =>
  u
    ? {
        id: u.id,
        name: u.name,
        username: u.username,
        avatarUrl: u.avatarUrl ?? null,
      }
    : null;

export const getConversations = async (req, res, next) => {
  try {
    const myParticipations =
      await db.orm.public.ConversationParticipant.where({
        userId: req.user.id,
      }).all();

    const conversationIds = myParticipations.map((p) => p.conversationId);
    if (conversationIds.length === 0) {
      return res.json({ conversations: [] });
    }

    const conversations = await Promise.all(
      conversationIds.map(async (convId) => {
        const conv = await db.orm.public.Conversation.where({
          id: convId,
        }).first();
        if (!conv) return null;

        const participants =
          await db.orm.public.ConversationParticipant.where({
            conversationId: convId,
          })
            .include("user")
            .all();

        const otherParticipant = participants.find(
          (p) => p.userId !== req.user.id
        );
        const myPart = participants.find((p) => p.userId === req.user.id);

        const messages = await db.orm.public.Message.where({
          conversationId: convId,
        })
          .orderBy((m) => m.createdAt.desc())
          .all();

        const lastMessage = messages[0] || null;
        const unreadCount = messages.filter(
          (m) =>
            m.senderId !== req.user.id &&
            (!myPart?.lastReadAt ||
              new Date(m.createdAt) > new Date(myPart.lastReadAt))
        ).length;

        return {
          id: conv.id,
          updatedAt: conv.updatedAt,
          otherUser: formatUser(otherParticipant?.user),
          lastMessage: lastMessage
            ? {
                id: lastMessage.id,
                body: lastMessage.body,
                mediaUrl: lastMessage.mediaUrl,
                senderId: lastMessage.senderId,
                createdAt: lastMessage.createdAt,
              }
            : null,
          unreadCount,
        };
      })
    );

    const sorted = conversations
      .filter(Boolean)
      .sort(
        (a, b) =>
          new Date(b.lastMessage?.createdAt || b.updatedAt) -
          new Date(a.lastMessage?.createdAt || a.updatedAt)
      );

    res.json({ conversations: sorted });
  } catch (error) {
    next(error);
  }
};

export const startOrGetConversation = async (req, res, next) => {
  try {
    const recipientId = Number(req.body.recipientId);
    if (!Number.isInteger(recipientId) || recipientId <= 0) {
      throw new AppError("Valid recipientId is required", 400);
    }
    if (recipientId === req.user.id) {
      throw new AppError("Cannot start a conversation with yourself", 400);
    }

    const recipient = await db.orm.public.User.where({
      id: recipientId,
    }).first();
    if (!recipient) {
      throw new AppError("Recipient user not found", 404);
    }

    // Check if a 1-on-1 conversation already exists
    const myParts = await db.orm.public.ConversationParticipant.where({
      userId: req.user.id,
    }).all();

    for (const part of myParts) {
      const other = await db.orm.public.ConversationParticipant.where({
        conversationId: part.conversationId,
        userId: recipientId,
      }).first();
      if (other) {
        return res.json({
          conversation: {
            id: part.conversationId,
            otherUser: formatUser(recipient),
          },
        });
      }
    }

    const created = await db.orm.public.Conversation.create({});
    await db.orm.public.ConversationParticipant.create({
      conversationId: created.id,
      userId: req.user.id,
      lastReadAt: new Date(),
    });
    await db.orm.public.ConversationParticipant.create({
      conversationId: created.id,
      userId: recipientId,
    });

    res.status(201).json({
      conversation: {
        id: created.id,
        otherUser: formatUser(recipient),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const conversationId = Number(req.params.id);
    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      throw new AppError("Conversation not found", 404);
    }

    const participant = await db.orm.public.ConversationParticipant.where({
      conversationId,
      userId: req.user.id,
    }).first();

    if (!participant) {
      throw new AppError("Access denied", 403);
    }

    await db.orm.public.ConversationParticipant.where({
      id: participant.id,
    }).update({
      lastReadAt: new Date(),
    });

    const messages = await db.orm.public.Message.where({ conversationId })
      .include("sender")
      .orderBy((m) => m.createdAt.asc())
      .all();

    res.json({
      messages: messages.map((m) => ({
        id: m.id,
        conversationId: m.conversationId,
        body: m.body,
        mediaUrl: m.mediaUrl,
        senderId: m.senderId,
        sender: formatUser(m.sender),
        createdAt: m.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const conversationId = Number(req.params.id);
    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      throw new AppError("Conversation not found", 404);
    }

    const participant = await db.orm.public.ConversationParticipant.where({
      conversationId,
      userId: req.user.id,
    }).first();

    if (!participant) {
      throw new AppError("Access denied", 403);
    }

    const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
    const mediaUrl = req.body.mediaUrl || null;

    if (!body && !mediaUrl) {
      throw new AppError("Message body or mediaUrl is required", 400);
    }

    const created = await db.orm.public.Message.create({
      conversationId,
      senderId: req.user.id,
      body,
      mediaUrl,
    });

    await db.orm.public.ConversationParticipant.where({
      id: participant.id,
    }).update({
      lastReadAt: new Date(),
    });

    const sender = await db.orm.public.User.where({
      id: req.user.id,
    }).first();

    const payload = {
      id: created.id,
      conversationId: created.conversationId,
      body: created.body,
      mediaUrl: created.mediaUrl,
      senderId: created.senderId,
      sender: formatUser(sender),
      createdAt: created.createdAt,
    };

    const allParticipants =
      await db.orm.public.ConversationParticipant.where({
        conversationId,
      }).all();

    for (const p of allParticipants) {
      if (p.userId !== req.user.id) {
        emitToUser(p.userId, "message:new", payload);
      }
    }

    res.status(201).json({ message: payload });
  } catch (error) {
    next(error);
  }
};
