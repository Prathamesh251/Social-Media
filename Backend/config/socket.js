import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import env from "./env.js";

let io = null;
const onlineUserCounts = new Map();

function getOnlineUserIds() {
  return Array.from(onlineUserCounts.keys());
}

function parseCookieValue(cookieHeader, name) {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(";");
  for (const cookie of cookies) {
    const [key, ...rest] = cookie.trim().split("=");
    if (key === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

function extractSocketToken(socket) {
  if (socket.handshake.auth?.token) {
    return socket.handshake.auth.token;
  }
  const authHeader = socket.handshake.headers?.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return parseCookieValue(socket.handshake.headers?.cookie, "access_token");
}

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigin === "*" ? true : env.corsOrigin,
      credentials: true,
    },
  });

  // Authenticate every socket connection before allowing it
  io.use((socket, next) => {
    const token = extractSocketToken(socket);
    if (!token) {
      return next(new Error("Authentication required"));
    }

    try {
      const payload = jwt.verify(token, env.jwtAccessSecret);
      socket.userId = Number(payload.sub);
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const userRoom = `user:${socket.userId}`;
    socket.join(userRoom);

    const prevCount = onlineUserCounts.get(socket.userId) || 0;
    onlineUserCounts.set(socket.userId, prevCount + 1);
    if (prevCount === 0) {
      io.emit("user:online", { userId: socket.userId });
    }
    socket.emit("presence:list", { userIds: getOnlineUserIds() });

    console.log(`Socket connected: ${socket.id} (user ${socket.userId})`);

    socket.on("presence:get", () => {
      socket.emit("presence:list", { userIds: getOnlineUserIds() });
    });

    socket.on("typing:start", ({ recipientId, conversationId }) => {
      if (!recipientId || !conversationId) return;
      emitToUser(Number(recipientId), "typing:start", {
        conversationId: Number(conversationId),
        userId: socket.userId,
      });
    });

    socket.on("typing:stop", ({ recipientId, conversationId }) => {
      if (!recipientId || !conversationId) return;
      emitToUser(Number(recipientId), "typing:stop", {
        conversationId: Number(conversationId),
        userId: socket.userId,
      });
    });

    socket.on("disconnect", () => {
      const currentCount = onlineUserCounts.get(socket.userId) || 0;
      if (currentCount <= 1) {
        onlineUserCounts.delete(socket.userId);
        io.emit("user:offline", { userId: socket.userId });
      } else {
        onlineUserCounts.set(socket.userId, currentCount - 1);
      }
      console.log(`Socket disconnected: ${socket.id} (user ${socket.userId})`);
    });
  });

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error("Socket.IO has not been initialized!");
  }
  return io;
}

export function emitToUser(userId, event, data) {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, data);
}
