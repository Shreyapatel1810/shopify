import mongoose from "mongoose";
import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";

const isId = (id) => mongoose.Types.ObjectId.isValid(id);
const uid = (req) => req.user?.id || req.userId;

export const getWishlist = async (req, res) => {
  try {
    const wl = await Wishlist.findOne({ user: uid(req) }).populate({
      path: "products",
      select: "name price image stock rating numReviews category",
    });

    const products = wl?.products?.filter(Boolean) || [];
    res.json({
      success: true,
      products,
      ids: products.map((p) => String(p._id)),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!isId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid product" });
    }

    const exists = await Wishlist.exists({ user: uid(req), products: productId });

    let wl;
    if (exists) {
      wl = await Wishlist.findOneAndUpdate(
        { user: uid(req) },
        { $pull: { products: productId } },
        { new: true }
      );
    } else {
      const product = await Product.exists({ _id: productId });
      if (!product) {
        return res.status(404).json({ success: false, message: "Product not found" });
      }
      wl = await Wishlist.findOneAndUpdate(
        { user: uid(req) },
        { $addToSet: { products: productId } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    }

    res.json({
      success: true,
      wishlisted: !exists,
      message: exists ? "Removed from wishlist" : "Added to wishlist",
      ids: wl.products.map(String),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!isId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid product" });
    }

    const wl = await Wishlist.findOneAndUpdate(
      { user: uid(req) },
      { $pull: { products: productId } },
      { new: true }
    );

    res.json({
      success: true,
      message: "Removed from wishlist",
      ids: (wl?.products || []).map(String),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};