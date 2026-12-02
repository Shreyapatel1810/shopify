
import express from "express";

import {
  placeOrder,
  getMyOrders,
  getOrder,
  cancelOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  updatePaymentStatus,
  submitPaymentReference,
  refundOrder,
  requestRefund,
} from "../controller/orderController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// ADMIN ROUTES
router.get("/admin/all", adminMiddleware, getAllOrders);
router.get("/admin/:id", adminMiddleware, getOrderById);

router.put("/admin/:id/status", adminMiddleware, updateOrderStatus);
router.put("/admin/:id/payment", adminMiddleware, updatePaymentStatus);
router.put("/admin/:id/refund", adminMiddleware, refundOrder);

// CUSTOMER ROUTES
router.post("/", authMiddleware, placeOrder);
router.get("/my", authMiddleware, getMyOrders);
router.get("/:id", authMiddleware, getOrder);

router.put("/:id/cancel", authMiddleware, cancelOrder);
router.put("/:id/payment-reference", authMiddleware, submitPaymentReference);

// Customer refund request
router.post("/:id/refund-request", authMiddleware, requestRefund);

export default router;
