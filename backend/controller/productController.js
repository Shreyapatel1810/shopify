import Product from "../models/Product.js";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Category from "../models/Category.js";
import {SIZES} from "../models/Cart.js";
import { emitToAll } from "../socket.js";   
import { sizesForCategory } from "../utils/sizes.js";

const REVIEW_ALLOWED_STATUSES = ["Delivered"];

const hasPurchased = async (userId, productId) => {
  const order = await Order.exists({
    user: userId,
    "items.product": productId,
    status: { $in: REVIEW_ALLOWED_STATUSES },
  });
  return !!order;
};

const getUserId = (req) =>
  req.user?.id || req.user?._id || req.user?.userId || null;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseSizes = (raw,allowed= SIZES) => {
  if (raw === undefined || raw === null || raw === "") return [];
  const arr = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!Array.isArray(arr)) throw new Error("Invalid sizes format");

  const seen = new Set();
  return arr
    .filter((s) => s && String(s.size || "").trim() && s.price !== "" && !isNaN(s.price))
    .map((s) => {
      const size = String(s.size).trim();
      if (!allowed.includes(size)) throw new Error(`Size ${size} is not available for this category`);
      if (seen.has(size)) throw new Error(`Duplicate size: ${size}`);
      seen.add(size);
      const price = Number(s.price);
      const stock = Math.floor(Number(s.stock) || 0);
      if (price < 0 || stock < 0) throw new Error("Price and stock cannot be negative");
      return { size, price, stock };
    });
};

const applySizeTotals = (obj, sizes) => {
  if (!sizes.length) return;
  obj.price = Math.min(...sizes.map((s) => s.price));
  obj.stock = sizes.reduce((sum, s) => sum + s.stock, 0);
};

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  rating: { rating: -1, numReviews: -1, _id: 1 },
};

export const getAllProducts = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, minRating, inStock, sort } = req.query;
    const filter = {};

    if (category) {
      const list = String(category).split(",").map((s) => s.trim()).filter(Boolean);
      if (list.length) filter.category = { $in: list };
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [{ name: rx }, { description: rx }];
    }

    const price = {};
    if (minPrice !== undefined && minPrice !== "" && !isNaN(minPrice)) price.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== "" && !isNaN(maxPrice)) price.$lte = Number(maxPrice);
    if (Object.keys(price).length) filter.price = price;

    if (minRating && !isNaN(minRating)) filter.rating = { $gte: Number(minRating) };
    if (inStock === "true") filter.stock = { $gt: 0 };

    if (req.query.size) {
      const sizeList = String(req.query.size).split(",").map((s) => s.trim()).filter(Boolean);
      if (sizeList.length) filter["sizes.size"] = { $in: sizeList };
    }

    const query = Product.find(filter)
      .select("-reviews")
      .sort(SORTS[sort] || SORTS.newest);

    if (req.query.page === undefined) {
      const products = await query;
      return res.json({ success: true, products, total: products.length });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit) || 12));

    const [products, total] = await Promise.all([
      query.skip((page - 1) * limit).limit(limit),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      products,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getRelatedProducts = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    const products = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
    }).limit(4);
    res.json({ success: true, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "At least one image is required" });
    }

    const cat = await Category.findOne({ slug: req.body.category });
    if (!cat) {
      return res.status(400).json({ success: false, message: "Invalid category" });
    }

    let sizes = [];
    try {
         sizes = parseSizes(req.body.sizes, sizesForCategory(cat.slug));
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    const image = req.files.map((f) => `/uploads/${f.filename}`);
    const payload = { ...req.body, category: cat.slug, image, sizes };
    applySizeTotals(payload, sizes);

    const product = await Product.create(payload);
    res.status(201).json({ success: true, product });
  } catch (error) {
    console.error("createProduct error:", error);
    res.status(400).json({ success: false, message: error.message });
  }
};
export const updateProduct = async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.reservedStock;
    delete data.isDeleted;
    delete data.deletedAt;
    delete data.reviews;

    // ---------- category ----------
    if (data.category) {
      const cat = await Category.findOne({ slug: data.category });
      if (!cat) {
        return res.status(400).json({ success: false, message: "Invalid category" });
      }
      data.category = cat.slug;
    }

    // ---------- images: keep old ones, drop removed, add new ----------
    const newImages = (req.files || []).map((f) => `/uploads/${f.filename}`);

    if (newImages.length > 0 || data.removedImages) {
      const current = await Product.findById(req.params.id).select("image");
      if (!current) {
        return res.status(404).json({ success: false, message: "Product not found" });
      }

      let removedList = [];
      try {
        removedList = JSON.parse(data.removedImages || "[]");
      } catch {
        removedList = [];
      }

      const kept = (current.image || []).filter((img) => !removedList.includes(img));
      const finalImages = [...kept, ...newImages];

      if (finalImages.length === 0) {
        return res.status(400).json({ success: false, message: "At least one image is required" });
      }
      if (finalImages.length > 5) {
        return res.status(400).json({ success: false, message: "Maximum 5 images allowed" });
      }
      data.image = finalImages;
    }
    delete data.removedImages;

    // ---------- size-wise price & stock ----------
    if (data.sizes !== undefined) {
      try {
        const sizes = parseSizes(data.sizes, sizesForCategory(data.category));
        const existing = await Product.findById(req.params.id).select("sizes reservedStock");
        if (!existing) {
          return res.status(404).json({ success: false, message: "Product not found" });
        }

        const hadSizes = (existing.sizes || []).length > 0;

        // Switching from no sizes to sizes while stock is reserved at product level
        if (!hadSizes && sizes.length > 0 && Number(existing.reservedStock || 0) > 0) {
          throw new Error(
            `Cannot add sizes while ${existing.reservedStock} units are reserved for paid orders`
          );
        }

        const reservedBySize = new Map(
          (existing.sizes || []).map((s) => [s.size, Number(s.reservedStock || 0)])
        );

        // Don't allow removing a size that has reserved stock
        for (const [size, reserved] of reservedBySize) {
          if (reserved > 0 && !sizes.some((s) => s.size === size)) {
            throw new Error(`Cannot remove size ${size}: ${reserved} reserved for paid orders`);
          }
        }

        // Stock can't go below what is reserved
        const withReserved = sizes.map((s) => {
          const reservedStock = reservedBySize.get(s.size) || 0;
          if (s.stock < reservedStock) {
            throw new Error(`Size ${s.size}: stock cannot be below reserved (${reservedStock})`);
          }
          return { ...s, reservedStock };
        });

        data.sizes = withReserved;

        if (withReserved.length > 0) {
          applySizeTotals(data, withReserved);
          data.reservedStock = withReserved.reduce((sum, s) => sum + s.reservedStock, 0);
        }
        // No sizes: product-level price/stock/reservedStock are left as sent / untouched
      } catch (err) {
        return res.status(400).json({ success: false, message: err.message });
      }
    }

    // ---------- save ----------
    const product = await Product.findByIdAndUpdate(req.params.id, data, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    try {
      emitToAll("product:stock", {
        productId: String(product._id),
        stock: product.stock,
        reservedStock: product.reservedStock,
        sizes: product.sizes,
      });
    } catch (err) {
      console.error("socket emit error:", err.message);
    }

    res.json({ success: true, product });
  } catch (error) {
    console.error("updateProduct error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.softDeleteById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    res.json({ success: true, message: "Product deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const recalcRating = (product) => {
  product.numReviews = product.reviews.length;
  product.rating = product.numReviews
    ? Number(
        (
          product.reviews.reduce((sum, r) => sum + r.rating, 0) /
          product.numReviews
        ).toFixed(1)
      )
    : 0;
};

export const canReview = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.json({ success: true, canReview: false, hasReviewed: false });
    }

    const product = await Product.findById(req.params.id).select("reviews");
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const purchased = await hasPurchased(userId, product._id);
    const hasReviewed = product.reviews.some(
      (r) => r.user.toString() === String(userId)
    );

    res.json({ success: true, canReview: purchased, hasReviewed });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addReview = async (req, res) => {
  try {
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || "").trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be 1 to 5" });
    }
    if (!comment) {
      return res.status(400).json({ success: false, message: "Comment is required" });
    }

    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Token has no user id. Please log in again.",
      });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account no longer exists. Please sign up again.",
      });
    }

    const purchased = await hasPurchased(userId, product._id);
    if (!purchased) {
      return res.status(403).json({
        success: false,
        message: "You can review this product only after purchasing it",
      });
    }

    const existing = product.reviews.find(
      (r) => r.user.toString() === String(userId)
    );

    if (existing) {
      existing.rating = rating;
      existing.comment = comment;
      existing.name = user.name;
    } else {
      product.reviews.unshift({ user: user._id, name: user.name, rating, comment });
    }

    recalcRating(product);
    await product.save();

    res.status(201).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: "Please log in again." });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    product.reviews = product.reviews.filter(
      (r) => r.user.toString() !== String(userId)
    );

    recalcRating(product);
    await product.save();

    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};