
import app from "../app.js";
import connectDB from "../config/db.js";

const allowedOrigins = [
  "http://localhost:5173",
  (process.env.FRONTEND_URL || "").trim().replace(/\/+$/, ""),
  "https://shopify-xva1.vercel.app",
].filter(Boolean);

export default async function handler(req, res) {
  const origin = req.headers.origin;

 if (origin && allowedOrigins.includes(origin)) {
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    req.headers["access-control-request-headers"] || "Content-Type, Authorization"
  );
  res.setHeader("Access-Control-Max-Age", "86400");
  res.setHeader("Vary", "Origin, Access-Control-Request-Headers");
}

  // Preflight: database connect kiye bina turant jawab do
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    await connectDB();
    return app(req, res);
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
}