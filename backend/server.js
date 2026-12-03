
import dotenv from "dotenv";
dotenv.config();

import http from "http";
import app from "./app.js";
import connectDB from "./config/db.js";
import { initSocket } from "./socket.js";
import { seedCategories } from "./controller/categoryController.js";

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

initSocket(server);

connectDB()
  .then(async () => {
    await seedCategories();

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database connection failed:", error);
    process.exit(1);
  });
