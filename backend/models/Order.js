
import mongoose from "mongoose";
import { ALL_SIZES } from "../utils/sizes.js";

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        name: {
          type: String,
          required: true,
        },
        price: {
          type: Number,
          required: true,
        },
        image: {
          type: String,
          default: "",
        },
        size: {
          type: String,
          enum: ALL_SIZES,
          default: "M",
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
      },
    ],

    address: {
      fullName: {
        type: String,
        required: true,
        trim: true,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
      },
      line1: {
        type: String,
        required: true,
        trim: true,
      },
      line2: {
        type: String,
        default: "",
        trim: true,
      },
      city: {
        type: String,
        required: true,
        trim: true,
      },
      state: {
        type: String,
        required: true,
        trim: true,
      },
      pincode: {
        type: String,
        required: true,
        trim: true,
      },
    },

    paymentMethod: {
      type: String,
      enum: ["COD", "BANK_TRANSFER", "ONLINE"],
      default: "COD",
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },

    paymentReference: {
      type: String,
      default: "",
    },

    // Razorpay payment details
razorpayOrderId: {
  type: String,
  default: "",
  index: true,
},

razorpayPaymentId: {
  type: String,
  default: "",
},

razorpaySignature: {
  type: String,
  default: "",
},

razorpayRefundId: {
  type: String,
  default: "",
},

    paymentNote: {
      type: String,
      default: "",
    },

    paymentVerifiedAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: [
        "Placed",
        "In Progress",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Placed",
    },

    itemsTotal: {
      type: Number,
      required: true,
    },

    couponCode: {
      type: String,
      default: "",
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    shippingFee: {
      type: Number,
      default: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    // Inventory lifecycle
    inventoryStatus: {
      type: String,
      enum: ["awaiting", "reserved", "deducted", "released"],
      default: "awaiting",
    },

    // Refund lifecycle
    refundStatus: {
      type: String,
      enum: ["none", "pending", "refunded"],
      default: "none",
    },

    // Customer refund request details
    refundRequestedAt: {
      type: Date,
      default: null,
    },

    refundRequestNote: {
      type: String,
      default: "",
    },

    // Admin refund details
    refundNote: {
      type: String,
      default: "",
    },

    refundReference: {
      type: String,
      default: "",
    },

    refundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ paymentReference: 1 });
orderSchema.index({ refundReference: 1 });
orderSchema.index({ refundStatus: 1 });

export default mongoose.model("Order", orderSchema);
