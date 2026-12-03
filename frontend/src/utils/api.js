// Local dev (npm run dev): backend port 5000 par hai (PC aur phone dono par chalega)
// Production (Vercel): same domain use hoga, /api ko vercel.json backend ko forward karega
const HOST = window.location.hostname;

export const SERVER = import.meta.env.DEV ? `http://${HOST}:5000` : "";
export const API = `${SERVER}/api`;

export const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
});

export default API;