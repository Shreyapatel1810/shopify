// On your PC this is "localhost", on a phone it is "192.168.1.20"
const HOST = window.location.hostname;

export const API = `http://${HOST}:5000/api`;
export const SERVER = `http://${HOST}:5000`;

export const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
});

export default API;