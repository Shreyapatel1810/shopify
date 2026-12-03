const HOST = window.location.hostname;

export const SERVER = import.meta.env.DEV ? `http://${HOST}:5000` : "";
export const API = `${SERVER}/api`;

export const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
});

export default API;