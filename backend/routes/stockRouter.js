
import express from "express";
import {
  getStockProducts,
  updateStock,
} from "../controller/stockController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

router.get("/admin/all", authMiddleware, adminMiddleware, getStockProducts);

router.put("/admin/:id", authMiddleware, adminMiddleware, updateStock);

export default router;
