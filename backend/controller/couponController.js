import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";

const CODE_RE = /^[A-Z0-9_-]{3,20}$/;
const uid = (req) => req.user?.id || req.userId;

export class CouponError extends Error {}

export const normalizeCode = (c) => String(c || "").trim().toUpperCase();
const round2 = (n) => Math.round(n * 100) / 100;

export const calcDiscount = (coupon, subtotal) => {
  let d =
    coupon.type === "percent"
      ? (subtotal * coupon.value) / 100
      : coupon.value;

  if (coupon.type === "percent" && coupon.maxDiscount > 0) {
    d = Math.min(d, coupon.maxDiscount);
  }
  return round2(Math.max(0, Math.min(d, subtotal))); 
};

export const checkCoupon = async (rawCode, subtotal, userId) => {
  const code = normalizeCode(rawCode);
  if (!code) throw new CouponError("Enter a promo code");

  const coupon = await Coupon.findOne({ code });
  if (!coupon || !coupon.active) throw new CouponError("Invalid promo code");

  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    throw new CouponError("This promo code has expired");
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    throw new CouponError("This promo code has reached its usage limit");
  }
  if (subtotal < coupon.minOrder) {
    throw new CouponError(`Minimum order of ₹${coupon.minOrder} required for this code`);
  }

  if (coupon.perUserLimit > 0 && userId) {
    const used = await Order.countDocuments({
      user: userId,
      couponCode: coupon.code,
      status: { $ne: "Cancelled" },
    });
    if (used >= coupon.perUserLimit) {
      throw new CouponError("You have already used this promo code");
    }
  }

  const discount = calcDiscount(coupon, subtotal);
  if (discount <= 0) throw new CouponError("This promo code does not apply to your cart");

  return { coupon, discount };
};

export const validateCoupon = async (req, res) => {
  try {
    const subtotal = Number(req.body.subtotal);
    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return res.status(400).json({ success: false, message: "Your cart is empty" });
    }

    const { coupon, discount } = await checkCoupon(req.body.code, subtotal, uid(req));

    res.json({
      success: true,
      message: `${coupon.code} applied`,
      coupon: {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        description: coupon.description,
      },
      discount,
      total: round2(subtotal - discount),
    });
  } catch (error) {
    if (error instanceof CouponError) {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

const buildFields = (body, { requireCode }) => {
  const data = {};

  if (requireCode) {
    const code = normalizeCode(body.code);
    if (!CODE_RE.test(code)) {
      return { error: "Code must be 3 to 20 characters: letters, numbers, - or _" };
    }
    data.code = code;
  }

  if (!["percent", "flat"].includes(body.type)) {
    return { error: "Choose percent or flat" };
  }
  data.type = body.type;

  const value = Number(body.value);
  if (!Number.isFinite(value) || value <= 0) {
    return { error: "Discount value must be greater than 0" };
  }
  if (body.type === "percent" && value > 100) {
    return { error: "Percent cannot be more than 100" };
  }
  data.value = value;

  for (const key of ["minOrder", "maxDiscount", "usageLimit", "perUserLimit"]) {
    const n = Number(body[key] ?? 0);
    if (!Number.isFinite(n) || n < 0) return { error: `${key} must be 0 or more` };
    data[key] = n;
  }

  if (body.expiresAt) {
    const d = new Date(body.expiresAt);
    if (Number.isNaN(d.getTime())) return { error: "Invalid expiry date" };
    data.expiresAt = d;
  } else {
    data.expiresAt = null;
  }

  data.description = String(body.description || "").trim();
  data.active = body.active === undefined ? true : Boolean(body.active);

  return { data };
};

export const listCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createCoupon = async (req, res) => {
  try {
    const { error, data } = buildFields(req.body, { requireCode: true });
    if (error) return res.status(400).json({ success: false, message: error });

    const coupon = await Coupon.create(data);
    res.status(201).json({ success: true, coupon });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "This code already exists" });
    }
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateCoupon = async (req, res) => {
  try {
    const { error, data } = buildFields(req.body, { requireCode: false });
    if (error) return res.status(400).json({ success: false, message: error });

    const coupon = await Coupon.findByIdAndUpdate(req.params.id, data, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }
    res.json({ success: true, coupon });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }
    res.json({ success: true, message: "Coupon deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};