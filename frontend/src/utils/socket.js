import { io } from "socket.io-client";

// Local dev me backend se connect hoga (PC aur phone dono par chalega).
// Vercel (production) par serverless me live socket nahi chalta, isliye connect nahi karenge.
const IS_DEV = import.meta.env.DEV;
const SOCKET_URL = `http://${window.location.hostname}:5000`;

const sockets = {};

export const connectSocket = (kind = "user") => {
  sockets[kind]?.disconnect();
  const token = localStorage.getItem(kind === "admin" ? "adminToken" : "token");

  // Production me bhi socket object return hota hai (taaki socket.on(...) crash na kare),
  // bas autoConnect off hai, to koi network request nahi jati.
  sockets[kind] = io(SOCKET_URL, {
    auth: { token },
    autoConnect: IS_DEV,
  });
  return sockets[kind];
};

export const getSocket = (kind = "user") => sockets[kind] || null;

export const disconnectSocket = (kind = "user") => {
  sockets[kind]?.disconnect();
  delete sockets[kind];
};