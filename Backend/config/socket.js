import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import env from "./env.js";

let io = null;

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
    console.log(`Socket connected: ${socket.id} (user ${socket.userId})`);

    socket.on("disconnect", () => {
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
