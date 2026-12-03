import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Address from "../models/Address.js";
import Coupon from "../models/Coupon.js";
import { getSizeStock } from "../utils/pricing.js";
import { sendOrderEmail } from "../utils/orderEmails.js";
import { razorpay } from "../utils/razorpay.js";

import {
  restoreStock,
  reserveStock,
  deductStock,
  consumeReservedStock,
  releaseReservedStock,
} from "../utils/stock.js";

import {
  emitToAll,
  emitToAdmins,
  emitToUser,
} from "../socket.js";

import {
  checkCoupon,
  CouponError,
} from "./couponController.js";

import { loadPaymentSettings } from "./settingsController.js";
import { ALL_SIZES as SIZES } from "../utils/sizes.js";

const MAX_QTY = 10;
const SHIPPING_FEE = 0;
const LOW_STOCK = 5;

const PAY_METHODS = ["COD", "BANK_TRANSFER", "ONLINE"];
const PAY_STATUSES = ["pending", "paid", "failed"];

const REF_RE = /^[A-Z0-9]{6,30}$/;

const REF_MESSAGE =
  "Enter the transaction reference (UTR) from your bank: 6 to 30 letters or numbers";

const label = (s) => (s === "Placed" ? "Confirmed" : s);
const isPrepaid = (o) =>
  o.paymentMethod === "BANK_TRANSFER" || o.paymentMethod === "ONLINE";

const isId = (id) => mongoose.Types.ObjectId.isValid(id);

const cleanReference = (v) =>
  String(v ?? "").replace(/\s+/g, "").toUpperCase();

const referenceInUse = (reference, exceptId) =>
  Order.exists({
    paymentReference: reference,
    status: { $ne: "Cancelled" },
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });

const firstImage = (p) => {
  const list = [p.images, p.image]
    .flat(Infinity)
    .filter((x) => typeof x === "string" && x);

  return list[0] || "";
};

const releaseCoupon = async (order) => {
  if (!order.couponCode) return;

  try {
    await Coupon.updateOne(
      {
        code: order.couponCode,
        usedCount: { $gt: 0 },
      },
      {
        $inc: { usedCount: -1 },
      }
    );
  } catch (err) {
    console.error("releaseCoupon error:", err.message);
  }
};

const broadcastStock = async (productIds, alertLow = false) => {
  try {
    const ids = [...new Set(productIds.map(String))];

    const list = await Product.find({
      _id: { $in: ids },
    }).select("name stock reservedStock sizes");

    for (const p of list) {
      const stock = Number(p.stock || 0);
      const reservedStock = Number(p.reservedStock || 0);
      const availableStock = Math.max(0, stock - reservedStock);

      emitToAll("product:stock", {
        productId: String(p._id),
        stock,
        reservedStock,
        availableStock,
        sizes: p.sizes,
      });

      if (alertLow && availableStock <= LOW_STOCK) {
        emitToAdmins("stock:low", {
          productId: String(p._id),
          name: p.name,
          stock,
          reservedStock,
          availableStock,
        });
      }
    }
  } catch (err) {
    console.error("broadcastStock error:", err.message);
  }
};

// Check available stock for an order (per size).
const stockShortage = async (items) => {
  const need = new Map();
  for (const item of items) {
    const key = `${item.product}|${item.size}`;
    need.set(key, (need.get(key) || 0) + Number(item.quantity));
  }

  const ids = [...new Set(items.map((i) => String(i.product)))];
  const products = await Product.find({ _id: { $in: ids } });
  const found = new Map(products.map((p) => [String(p._id), p]));

  for (const [key, quantity] of need) {
    const [id, size] = key.split("|");
    const product = found.get(id);
    if (!product) return "A product in this order no longer exists";

    const { available } = getSizeStock(product, size);
    if (available < quantity) {
      return `Not enough stock for ${product.name} (${size}): needs ${quantity}, only ${available} available.`;
    }
  }
  return null;
};

// --------------------------------------------------
// PLACE ORDER
// --------------------------------------------------

export const placeOrder = async (req, res) => {
  try {
    const { items, addressId } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    if (!isId(addressId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a delivery address",
      });
    }

    const saved = await Address.findOne({
      _id: addressId,
      user: req.userId,
    });

    if (!saved) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    const clean = {
      fullName: saved.fullName,
      phone: saved.phone,
      line1: saved.line1,
      line2: saved.line2,
      city: saved.city,
      state: saved.state,
      pincode: saved.pincode,
    };

    const paymentMethod = req.body.paymentMethod || "COD";

    if (!PAY_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Choose a valid payment method",
      });
    }

    if (
      paymentMethod === "ONLINE" &&
      !(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
    ) {
      return res.status(400).json({
        success: false,
        message: "Online payment is not available right now",
      });
    }

    let paymentReference = "";

    if (paymentMethod === "BANK_TRANSFER") {
      const bank = await loadPaymentSettings();

      if (!bank.bankTransferEnabled) {
        return res.status(400).json({
          success: false,
          message: "Bank transfer is not available right now",
        });
      }

      paymentReference = cleanReference(req.body.paymentReference);

      if (!REF_RE.test(paymentReference)) {
        return res.status(400).json({
          success: false,
          message: REF_MESSAGE,
        });
      }

      if (await referenceInUse(paymentReference)) {
        return res.status(400).json({
          success: false,
          message: "This transaction reference is already used on another order",
        });
      }
    }

    const lines = new Map();

    for (const line of items) {
      if (!isId(line?.productId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product in cart",
        });
      }

      if (!SIZES.includes(line.size)) {
        return res.status(400).json({
          success: false,
          message: "Please select a size for every item",
        });
      }

      const quantity = Math.floor(Number(line.quantity));

      if (!quantity || quantity < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid quantity",
        });
      }

      const id = String(line.productId);
      const key = `${id}_${line.size}`;
      const previous = lines.get(key);

      lines.set(key, {
        id,
        size: line.size,
        qty: Math.min((previous?.qty || 0) + quantity, MAX_QTY),
      });
    }

    const perProduct = new Map();

    for (const line of lines.values()) {
      perProduct.set(line.id, (perProduct.get(line.id) || 0) + line.qty);
    }

    const products = await Product.find({
      _id: { $in: [...perProduct.keys()] },
    });

    if (products.length !== perProduct.size) {
      return res.status(400).json({
        success: false,
        message: "Some products in your cart are no longer available",
      });
    }

    const byId = new Map(products.map((p) => [String(p._id), p]));

    const orderItems = [...lines.values()].map((line) => {
      const product = byId.get(line.id);

      return {
        product: product._id,
        name: product.name,
        price: Number(product.price),
        image: firstImage(product),
        size: line.size,
        quantity: line.qty,
      };
    });

    for (const line of lines.values()) {
      const product = byId.get(line.id);
      const { available } = getSizeStock(product, line.size);

      if (available <= 0) {
        return res.status(400).json({
          success: false,
          message: `${product.name} (${line.size}) is out of stock`,
        });
      }
      if (available < line.qty) {
        return res.status(400).json({
          success: false,
          message: `Only ${available} left of ${product.name} (${line.size})`,
        });
      }
    }

    const itemsTotal = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    let coupon = null;
    let discount = 0;

    const couponCode = String(req.body.couponCode || "").trim();

    if (couponCode) {
      try {
        ({ coupon, discount } = await checkCoupon(
          couponCode,
          itemsTotal,
          req.userId
        ));
      } catch (err) {
        if (err instanceof CouponError) {
          return res.status(400).json({
            success: false,
            message: err.message,
          });
        }

        throw err;
      }
    }

    let couponClaimed = false;
    let order;

    try {
      if (coupon) {
        const claimed = await Coupon.updateOne(
          {
            _id: coupon._id,
            active: true,
            $or: [
              { usageLimit: 0 },
              { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
            ],
          },
          { $inc: { usedCount: 1 } }
        );

        if (claimed.modifiedCount !== 1) {
          throw new Error("This promo code has reached its usage limit");
        }

        couponClaimed = true;
      }

      order = await Order.create({
        user: req.userId,
        items: orderItems,
        address: clean,
        paymentMethod,
        paymentStatus: "pending",
        paymentReference,
        inventoryStatus: "awaiting",
        refundStatus: "none",
        itemsTotal,
        couponCode: coupon ? coupon.code : "",
        discount,
        shippingFee: SHIPPING_FEE,
        totalAmount: itemsTotal - discount + SHIPPING_FEE,
      });
    } catch (err) {
      if (couponClaimed) {
        await Coupon.updateOne(
          { _id: coupon._id, usedCount: { $gt: 0 } },
          { $inc: { usedCount: -1 } }
        );
      }

      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    // COD: hold the stock right away so two customers cannot buy the last item
    if (order.paymentMethod === "COD") {
      let problem = await stockShortage(order.items);

      if (!problem) {
        try {
          await reserveStock(order.items);
        } catch (e) {
          problem = e.message;
        }
      }

      if (problem) {
        order.status = "Cancelled";
        order.inventoryStatus = "released";
        await order.save({ validateModifiedOnly: true });
        await releaseCoupon(order);

        return res.status(409).json({
          success: false,
          message: "An item in your cart just went out of stock. Please check your cart.",
        });
      }

      order.inventoryStatus = "reserved";
      await order.save({ validateModifiedOnly: true });
      await broadcastStock(order.items.map((i) => i.product), true);
    }

    try {
      emitToAdmins("order:new", {
        orderId: String(order._id),
        customer: clean.fullName,
        total: order.totalAmount,
        method: order.paymentMethod,
      });
    } catch (err) {
      console.error("socket emit error:", err.message);
    }

    if (order.paymentMethod !== "ONLINE") sendOrderEmail(order, "placed");

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------------
// CUSTOMER: READ ORDERS
// --------------------------------------------------

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.userId }).sort({ createdAt: -1 });

    return res.json({ success: true, orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getOrder = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    return res.json({ success: true, order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// --------------------------------------------------
// CUSTOMER: CANCEL
// --------------------------------------------------

export const cancelOrder = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.status !== "Placed") {
      return res.status(400).json({
        success: false,
        message: `This order is already ${label(order.status).toLowerCase()} and cannot be cancelled`,
      });
    }

    if (isPrepaid(order) && order.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message:
          "Your payment is already confirmed. Please contact the store to cancel and request a refund.",
      });
    }

    // give the held stock back (COD orders hold stock from the start)
    if (order.inventoryStatus === "reserved") {
      await releaseReservedStock(order.items);
      order.inventoryStatus = "released";
    }

    order.status = "Cancelled";

    await order.save({ validateModifiedOnly: true });

    await releaseCoupon(order);

    sendOrderEmail(order, "cancelled");

    try {
      const payload = {
        orderId: String(order._id),
        status: order.status,
        paymentStatus: order.paymentStatus,
        refundStatus: order.refundStatus,
        inventoryStatus: order.inventoryStatus,
      };

      emitToAdmins("order:cancelled", {
        orderId: String(order._id),
        customer: order.address?.fullName,
      });

      emitToUser(String(order.user), "order:status", payload);
      emitToAdmins("order:updated", payload);
    } catch (err) {
      console.error("socket emit error:", err.message);
    }

    await broadcastStock(order.items.map((i) => i.product), true);

    return res.json({
      success: true,
      message: "Order cancelled",
      order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// --------------------------------------------------
// CUSTOMER: REQUEST REFUND
// --------------------------------------------------

export const requestRefund = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (!isPrepaid(order)) {
      return res.status(400).json({
        success: false,
        message: "Refund requests are not available for this payment method",
      });
    }

    if (order.paymentStatus !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Only confirmed payments can be refunded",
      });
    }

    if (!["Cancelled", "Delivered"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "You can request a refund only for cancelled or delivered orders",
      });
    }

    if (order.refundStatus === "pending") {
      return res.status(400).json({
        success: false,
        message: "You have already requested a refund",
      });
    }

    if (order.refundStatus === "refunded") {
      return res.status(400).json({
        success: false,
        message: "This order has already been refunded",
      });
    }

    order.refundStatus = "pending";
    order.refundRequestedAt = new Date();
    order.refundRequestNote = String(req.body.note || "").trim().slice(0, 300);

    await order.save({ validateModifiedOnly: true });

    const payload = {
      orderId: String(order._id),
      status: order.status,
      paymentStatus: order.paymentStatus,
      refundStatus: order.refundStatus,
      refundRequestedAt: order.refundRequestedAt,
      refundRequestNote: order.refundRequestNote,
    };

    try {
      emitToAdmins("order:updated", payload);
      emitToUser(String(order.user), "order:status", payload);
    } catch (err) {
      console.error("Refund request socket error:", err.message);
    }

    return res.json({
      success: true,
      message: "Refund request submitted successfully",
      order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// --------------------------------------------------
// CUSTOMER: SUBMIT BANK TRANSFER REFERENCE
// --------------------------------------------------

export const submitPaymentReference = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    const reference = cleanReference(req.body.reference);

    if (!REF_RE.test(reference)) {
      return res.status(400).json({ success: false, message: REF_MESSAGE });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.paymentMethod !== "BANK_TRANSFER") {
      return res.status(400).json({
        success: false,
        message: "This order is not paid by bank transfer",
      });
    }

    if (order.status === "Cancelled") {
      return res.status(400).json({ success: false, message: "This order is cancelled" });
    }

    if (order.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "This payment is already confirmed",
      });
    }

    if (await referenceInUse(reference, order._id)) {
      return res.status(400).json({
        success: false,
        message: "This transaction reference is already used on another order",
      });
    }

    order.paymentReference = reference;
    order.paymentStatus = "pending";
    order.paymentNote = "";

    await order.save({ validateModifiedOnly: true });

    try {
      emitToAdmins("order:updated", {
        orderId: String(order._id),
        status: order.status,
        paymentStatus: order.paymentStatus,
      });

      emitToAdmins("payment:submitted", {
        orderId: String(order._id),
        customer: order.address?.fullName,
        reference,
      });
    } catch (err) {
      console.error("socket emit error:", err.message);
    }

    return res.json({
      success: true,
      message: "Reference sent. We will confirm your payment soon.",
      order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// --------------------------------------------------
// ADMIN: READ ORDERS
// --------------------------------------------------

const NEXT = {
  Placed: ["In Progress", "Cancelled"],
  "In Progress": ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

export const getAllOrders = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status && NEXT[req.query.status]) {
      filter.status = req.query.status;
    }

    const orders = await Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    return res.json({ success: true, orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    const order = await Order.findById(req.params.id).populate("user", "name email");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    return res.json({ success: true, order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// --------------------------------------------------
// ADMIN: UPDATE ORDER STATUS
// --------------------------------------------------

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    if (!NEXT[status]) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (!NEXT[order.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change an order from ${label(order.status)} to ${label(status)}`,
      });
    }

    // nothing prepaid ships before the payment is confirmed
    if (status === "Shipped" && isPrepaid(order) && order.paymentStatus !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Confirm the payment before shipping this order",
      });
    }

    // Delivery stock handling: based on what happened to the stock,
    // not on the payment type
    if (status === "Delivered") {
      if (isPrepaid(order) && order.paymentStatus !== "paid") {
        return res.status(400).json({
          success: false,
          message: "Confirm payment before delivery",
        });
      }

      if (order.inventoryStatus === "reserved") {
        // stock was held: remove it from stock AND from reserved
        await consumeReservedStock(order.items);
        order.inventoryStatus = "deducted";
      } else if (order.inventoryStatus !== "deducted") {
        // never held (older COD orders): just reduce stock
        await deductStock(order.items);
        order.inventoryStatus = "deducted";
      }

      if (order.paymentMethod === "COD") {
        order.paymentStatus = "paid";
        order.paymentVerifiedAt = new Date();
      }
    }

    // Cancellation stock handling
    if (status === "Cancelled") {
      if (isPrepaid(order) && order.paymentStatus === "paid") {
        // keep reserved stock until the refund is completed
      } else if (order.inventoryStatus === "reserved") {
        await releaseReservedStock(order.items);
        order.inventoryStatus = "released";
      }

      await releaseCoupon(order);
    }

    order.status = status;

    await order.save({ validateModifiedOnly: true });

    const customerId = String(order.user);

    await order.populate("user", "name email");

    const mailType = { Shipped: "shipped", Delivered: "delivered", Cancelled: "cancelled" }[status];
    if (mailType) sendOrderEmail(order, mailType);

    try {
      const payload = {
        orderId: String(order._id),
        status: order.status,
        paymentStatus: order.paymentStatus,
        refundStatus: order.refundStatus,
        inventoryStatus: order.inventoryStatus,
      };

      emitToUser(customerId, "order:status", payload);
      emitToAdmins("order:updated", payload);
    } catch (err) {
      console.error("socket emit error:", err.message);
    }

    if (status === "Cancelled" || status === "Delivered") {
      await broadcastStock(order.items.map((item) => item.product), true);
    }

    const refundDue =
      status === "Cancelled" && isPrepaid(order) && order.paymentStatus === "paid";

    return res.json({
      success: true,
      message: refundDue
        ? `Order cancelled. Customer can now request a refund of ₹${order.totalAmount}.`
        : `Order marked as ${label(status)}`,
      order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// --------------------------------------------------
// ADMIN CONFIRMS OR REJECTS BANK TRANSFER
// --------------------------------------------------

export const updatePaymentStatus = async (req, res) => {
  let stockReserved = false;

  try {
    const { paymentStatus } = req.body;

    const note = String(req.body.note || "").trim().slice(0, 200);

    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    if (!PAY_STATUSES.includes(paymentStatus)) {
      return res.status(400).json({ success: false, message: "Invalid payment status" });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.paymentMethod !== "BANK_TRANSFER") {
      return res.status(400).json({
        success: false,
        message: "Only bank transfer payments are confirmed by hand",
      });
    }

    if (order.status === "Cancelled") {
      return res.status(400).json({ success: false, message: "This order is cancelled" });
    }

    if (order.paymentStatus === "paid") {
      if (paymentStatus === "paid") {
        return res.json({
          success: true,
          message: "Payment is already confirmed",
          order,
        });
      }

      return res.status(400).json({
        success: false,
        message: "Confirmed payment cannot be changed. Use the refund process.",
      });
    }

    if (["Shipped", "Delivered"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "This order has already shipped",
      });
    }

    if (paymentStatus === "paid") {
      const shortage = await stockShortage(order.items);

      if (shortage) {
        return res.status(409).json({ success: false, message: shortage });
      }

      await reserveStock(order.items);
      stockReserved = true;
      order.inventoryStatus = "reserved";
    }

    order.paymentStatus = paymentStatus;
    order.paymentVerifiedAt = paymentStatus === "paid" ? new Date() : null;
    order.paymentNote = paymentStatus === "failed" ? note : "";

    try {
      await order.save({ validateModifiedOnly: true });
    } catch (saveError) {
      if (stockReserved) {
        await releaseReservedStock(order.items);
      }

      throw saveError;
    }

    const customerId = String(order.user);

    await order.populate("user", "name email");

    if (paymentStatus === "paid") sendOrderEmail(order, "paid");
    if (paymentStatus === "failed") sendOrderEmail(order, "failed");

    try {
      const payload = {
        orderId: String(order._id),
        status: order.status,
        paymentStatus: order.paymentStatus,
        inventoryStatus: order.inventoryStatus,
      };

      emitToUser(customerId, "order:payment", {
        ...payload,
        note: order.paymentNote,
      });

      emitToAdmins("order:updated", payload);
    } catch (err) {
      console.error("socket emit error:", err.message);
    }

    if (paymentStatus === "paid") {
      await broadcastStock(order.items.map((item) => item.product), true);
    }

    const messages = {
      paid: "Payment confirmed and stock moved to reserved stock",
      failed: "Payment marked as failed",
      pending: "Payment set to pending",
    };

    return res.json({
      success: true,
      message: messages[paymentStatus],
      order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// --------------------------------------------------
// ADMIN COMPLETES REFUND
// --------------------------------------------------

export const refundOrder = async (req, res) => {
  let stockRestored = false;

  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order" });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (!["ONLINE", "BANK_TRANSFER"].includes(order.paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Refund is not available for this payment method",
      });
    }

    if (order.paymentStatus !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Only paid orders can be refunded",
      });
    }

    if (order.refundStatus === "refunded") {
      return res.status(400).json({
        success: false,
        message: "This order is already refunded",
      });
    }

    if (order.refundStatus !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Customer has not requested a refund",
      });
    }

    if (!["Cancelled", "Delivered"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "Only cancelled or delivered orders can be refunded",
      });
    }

    // validate inventory BEFORE issuing the refund
    const previousInventoryStatus = order.inventoryStatus;

    if (!["reserved", "deducted"].includes(previousInventoryStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid inventory status for refund",
      });
    }

    if (previousInventoryStatus === "deducted" && order.status !== "Delivered") {
      return res.status(400).json({
        success: false,
        message: "Invalid inventory status",
      });
    }

    if (order.status === "Delivered" && req.body.itemsReturned !== true) {
      return res.status(400).json({
        success: false,
        message: "Confirm returned items have been received",
      });
    }

    let refundReference = "";

    // ONLINE: refund through Razorpay
    if (order.paymentMethod === "ONLINE") {
      if (!order.razorpayPaymentId) {
        return res.status(400).json({
          success: false,
          message: "No Razorpay payment ID found",
        });
      }

      try {
        const refund = await razorpay().payments.refund(order.razorpayPaymentId, {
          amount: Math.round(Number(order.totalAmount) * 100),
          notes: {
            orderId: String(order._id),
            reason: "Customer refund request",
          },
        });

        refundReference = refund.id;
        order.razorpayRefundId = refund.id;
      } catch (error) {
        return res.status(502).json({
          success: false,
          message: error?.error?.description || "Razorpay refund failed",
        });
      }
    }

    // BANK TRANSFER: admin types the refund UTR
    if (order.paymentMethod === "BANK_TRANSFER") {
      refundReference = cleanReference(req.body.refundReference);

      if (!REF_RE.test(refundReference)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid refund UTR/reference number",
        });
      }

      const existingRefund = await Order.exists({
        refundReference,
        refundStatus: "refunded",
        _id: { $ne: order._id },
      });

      if (existingRefund) {
        return res.status(400).json({
          success: false,
          message: "This refund reference is already used",
        });
      }
    }

    // restore inventory
    if (previousInventoryStatus === "reserved") {
      await releaseReservedStock(order.items);
      stockRestored = true;
    }

    if (previousInventoryStatus === "deducted") {
      await restoreStock(order.items);
      stockRestored = true;
    }

    // update order
    order.inventoryStatus = "released";
    order.refundStatus = "refunded";
    order.refundReference = refundReference;
    order.refundedAt = new Date();
    order.refundNote = String(req.body.note || "").trim().slice(0, 200);

    try {
      await order.save({ validateModifiedOnly: true });
    } catch (saveError) {
      // roll back inventory if the order could not be saved
      if (stockRestored) {
        if (previousInventoryStatus === "reserved") {
          await reserveStock(order.items);
        } else {
          await deductStock(order.items);
        }
      }

      throw saveError;
    }

    await broadcastStock(order.items.map((item) => item.product), true);

    sendOrderEmail(order, "refunded");

    const payload = {
      orderId: String(order._id),
      status: order.status,
      paymentStatus: order.paymentStatus,
      refundStatus: order.refundStatus,
      refundReference: order.refundReference,
      refundNote: order.refundNote,
      refundedAt: order.refundedAt,
      inventoryStatus: order.inventoryStatus,
    };

    emitToUser(String(order.user), "order:payment", payload);
    emitToUser(String(order.user), "order:status", payload);
    emitToAdmins("order:updated", payload);

    return res.json({
      success: true,
      message:
        order.paymentMethod === "ONLINE"
          ? "Razorpay refund initiated successfully"
          : "Bank transfer refund recorded successfully",
      order,
    });
  } catch (error) {
    console.error("Refund error:", error);

    return res.status(500).json({ success: false, message: error.message });
  }
};

// --------------------------------------------------
// ONLINE PAYMENT SETTLEMENT (verify or webhook). Safe to call twice.
// --------------------------------------------------

export const settleOnlinePayment = async (orderId, paymentId) => {
  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      paymentMethod: "ONLINE",
      paymentStatus: { $ne: "paid" },
      status: { $ne: "Cancelled" },
    },
    {
      $set: {
        paymentStatus: "paid",
        paymentVerifiedAt: new Date(),
        razorpayPaymentId: paymentId,
        paymentNote: "",
      },
    },
    { new: true }
  );

  // already settled (verify and webhook can both arrive)
  if (!order) return { order: await Order.findById(orderId) };

  let problem = await stockShortage(order.items);
  if (!problem) {
    try {
      await reserveStock(order.items);
    } catch (e) {
      problem = e.message;
    }
  }

  // money taken but stock is gone: refund and cancel
  if (problem) {
    try {
      const rf = await razorpay().payments.refund(paymentId, {
        amount: Math.round(Number(order.totalAmount) * 100),
      });
      order.refundReference = rf.id;
      order.refundStatus = "refunded";
      order.refundedAt = new Date();
      order.refundNote = "Automatic refund: item went out of stock";
    } catch (e) {
      console.error(
        "AUTO REFUND FAILED, refund manually in Razorpay:",
        paymentId,
        e?.error?.description || e.message
      );
      order.refundNote = "Automatic refund failed. Refund manually in Razorpay.";
    }
    order.status = "Cancelled";
    order.inventoryStatus = "released";
    await order.save({ validateModifiedOnly: true });
    await releaseCoupon(order);
    sendOrderEmail(order, "cancelled");
    return { order, outOfStock: true };
  }

  order.inventoryStatus = "reserved";
  await order.save({ validateModifiedOnly: true });

  try {
    const payload = {
      orderId: String(order._id),
      status: order.status,
      paymentStatus: order.paymentStatus,
      inventoryStatus: order.inventoryStatus,
    };
    emitToUser(String(order.user), "order:payment", payload);
    emitToAdmins("order:updated", payload);
    emitToAdmins("order:new", {
      orderId: String(order._id),
      customer: order.address?.fullName,
      total: order.totalAmount,
      method: order.paymentMethod,
    });
  } catch (err) {
    console.error("socket emit error:", err.message);
  }

  await broadcastStock(order.items.map((i) => i.product), true);
  sendOrderEmail(order, "paid");

  return { order };
};