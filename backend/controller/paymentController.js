import crypto from "crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import User from "../models/User.js";
import { razorpay } from "../utils/razorpay.js";
import { settleOnlinePayment } from "./orderController.js";

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Step 1: create a Razorpay order for an existing order
export const createRazorpayOrder = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    const order = await Order.findOne({ _id: orderId, user: req.userId });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (order.paymentMethod !== "ONLINE") {
      return res.status(400).json({ success: false, message: "This order is not an online payment order" });
    }
    if (order.status === "Cancelled") {
      return res.status(400).json({ success: false, message: "This order is cancelled" });
    }
    if (order.paymentStatus === "paid") {
      return res.status(400).json({ success: false, message: "This order is already paid" });
    }

    const amount = Math.round(Number(order.totalAmount) * 100); // paise

    // reuse the same Razorpay order on retry
    if (!order.razorpayOrderId) {
      const rzp = await razorpay().orders.create({
        amount,
        currency: "INR",
        receipt: `order_${order._id}`,
        notes: { orderId: String(order._id) },
      });
      order.razorpayOrderId = rzp.id;
      await order.save({ validateModifiedOnly: true });
    }

    const user = await User.findById(req.userId).select("name email");

    res.json({
      success: true,
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: order.razorpayOrderId,
      amount,
      currency: "INR",
      storeName: process.env.STORE_NAME || "Shopify",
      prefill: { name: user?.name || "", email: user?.email || "", contact: order.address?.phone || "" },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.error?.description || error.message,
    });
  }
};

// Step 2: browser sends the payment result, we verify the signature
export const verifyRazorpayPayment = async (req, res) => {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    const order = await Order.findOne({ _id: orderId, user: req.userId });
    if (!order || order.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ success: false, message: "Payment does not match this order" });
    }

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!safeEqual(expected, razorpay_signature)) {
      return res.status(400).json({ success: false, message: "Payment verification failed" });
    }

    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpaySignature = razorpay_signature;

    await order.save({ validateModifiedOnly: true });

    const result = await settleOnlinePayment(
  order._id,
  razorpay_payment_id
);
    if (result.outOfStock) {
      return res.status(409).json({
        success: false,
        message: "Payment received, but an item just went out of stock. Your order was cancelled and the amount is being refunded.",
      });
    }

    res.json({ success: true, message: "Payment successful", order: result.order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Backup: Razorpay tells us directly (works even if the customer closes the tab)
export const razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers["x-razorpay-signature"];
    if (!secret || !signature) return res.status(400).end();

    const expected = crypto.createHmac("sha256", secret).update(req.body).digest("hex");
    if (!safeEqual(expected, signature)) return res.status(400).end();

    const event = JSON.parse(req.body.toString());

    if (["payment.captured", "order.paid"].includes(event.event)) {
      const payment = event.payload?.payment?.entity;
      if (payment?.order_id) {
        const order = await Order.findOne({ razorpayOrderId: payment.order_id });
        if (order) await settleOnlinePayment(order._id, payment.id);
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error("razorpay webhook error:", error.message);
    res.status(500).end(); // Razorpay will retry
  }
};