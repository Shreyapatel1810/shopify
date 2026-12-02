import { Server } from "socket.io";
import jwt from "jsonwebtoken";

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: ["http://localhost:5173"], credentials: true }, // your Vite URL
  });

  // Optional auth: a valid token puts you in private rooms, no token = guest
  io.use((socket, next) => {
    const { token } = socket.handshake.auth || {};
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = String(decoded.id || decoded._id || decoded.userId || "");
        // never trust a role sent by the client, only the signed token
        socket.isAdmin = decoded.role === "admin" || decoded.isAdmin === true;
      } catch {
        // invalid or expired token: treated as a guest
      }
    }
    next();
  });

  io.on("connection", (socket) => {
    if (socket.userId) socket.join(`user:${socket.userId}`);
    if (socket.isAdmin) socket.join("admins");
  });

  return io;
};

export const getIO = () => io;

export const emitToAll = (event, payload) => io?.emit(event, payload);
export const emitToAdmins = (event, payload) => io?.to("admins").emit(event, payload);
export const emitToUser = (userId, event, payload) =>
  io?.to(`user:${String(userId)}`).emit(event, payload);