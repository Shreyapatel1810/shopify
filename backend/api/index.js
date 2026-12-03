
import app from "../app.js";
import connectDB from "../config/db.js";
import { seedCategories } from "../controller/categoryController.js";

let seedPromise;

export default async function handler(req, res) {
  try {
    await connectDB();

    if (!seedPromise) {
      seedPromise = seedCategories().catch((error) => {
        seedPromise = null;
        throw error;
      });
    }

    await seedPromise;

    return app(req, res);
  } catch (error) {
    console.error("Backend startup error:", error);

    return res.status(500).json({
      success: false,
      message: "Backend server error",
      error: process.env.NODE_ENV === "production"
        ? "Server configuration or database error"
        : error.message
    });
  }
}
