import express from "express";
import {
  validateCoupon,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from "../controller/couponController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import adminGuard from "../middleware/adminMiddleware.js";

const router = express.Router();

router.post("/validate", authMiddleware, validateCoupon);

router.get("/admin", adminGuard, listCoupons);
router.post("/admin", adminGuard, createCoupon);
router.put("/admin/:id", adminGuard, updateCoupon);
router.delete("/admin/:id", adminGuard, deleteCoupon);

export default router;