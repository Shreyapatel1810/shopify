import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { createRazorpayOrder, verifyRazorpayPayment } from "../controller/paymentController.js";

const router = express.Router();

router.post("/razorpay/create", authMiddleware, createRazorpayOrder);
router.post("/razorpay/verify", authMiddleware, verifyRazorpayPayment);

export default router;