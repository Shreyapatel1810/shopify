import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5000"; 

const sockets = {}; 

export const connectSocket = (kind = "user") => {
  sockets[kind]?.disconnect();
  const token = localStorage.getItem(kind === "admin" ? "adminToken" : "token");
  sockets[kind] = io(SOCKET_URL, { auth: { token } });
  return sockets[kind];
};

export const getSocket = (kind = "user") => sockets[kind] || null;

export const disconnectSocket = (kind = "user") => {
  sockets[kind]?.disconnect();
  delete sockets[kind];
};