
import mongoose from "mongoose";
import softDelete from "../utils/softDelete.js";
import { SIZES } from "./Cart.js";

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      required: true,
    },
    comment: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const sizeSchema = new mongoose.Schema(
  {
    size: { type: String, enum: SIZES, required: true },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    reservedStock: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    image: {
      type: [String],
      required: true,
      default: [],
    },

    category: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    // Physical stock quantity.
    stock: {
      type: Number,
      required: true,
      min: 0,
    },

    // Quantity reserved for confirmed bank transfers.
    reservedStock: {
      type: Number,
      default: 0,
      min: 0,
    },

    description: {
      type: String,
      default: "",
    },

    sizes: {
      type: [sizeSchema],
      default: [],
    },

    available: {
      type: Boolean,
      default: true,
    },

    reviews: {
      type: [reviewSchema],
      default: [],
    },

    rating: {
      type: Number,
      default: 0,
    },

    numReviews: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Product filters and sorting indexes.
productSchema.index({ category: 1, price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ rating: -1, numReviews: -1 });
productSchema.index({ stock: 1 });
productSchema.index({ reservedStock: 1 });

productSchema.plugin(softDelete);

export default mongoose.model("Product", productSchema);
