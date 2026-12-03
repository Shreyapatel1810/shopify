
import express from "express";
import cors from "cors";
import path from "path";

import authRouter from "./routes/authRouter.js";
import cartRouter from "./routes/cartRouter.js";
import productRouter from "./routes/productRouter.js";
import userRouter from "./routes/userRouter.js";
import categoryRouter from "./routes/categoryRouter.js";
import orderRouter from "./routes/orderRouter.js";
import addressRouter from "./routes/addressRouter.js";
import wishlistRouter from "./routes/wishlistRouter.js";
import couponRouter from "./routes/couponRouter.js";
import stockRouter from "./routes/stockRouter.js";
import settingsRouter from "./routes/settingsRouter.js";
import paymentRouter from "./routes/paymentRouter.js";

import { razorpayWebhook } from "./controller/paymentController.js";

const app = express();
const clean = (u) => (u || "").trim().replace(/\/+$/, "");

const allowedOrigins = [
  "http://localhost:5173",
  clean(process.env.FRONTEND_URL),
  "https://shopify-xva1.vercel.app",
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Backend API is working"
    });
});

// Keep webhook before express.json()
app.post(
  "/api/payments/razorpay/webhook",
  express.raw({ type: "application/json" }),
  razorpayWebhook
);

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Backend server is running");
});

app.get("/users", (req, res) => {
  res.json([
    { name: "shreya", email: "shreya@gmail.com" }
  ]);
});

app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);
app.use("/api/cart", cartRouter);
app.use("/api/products", productRouter);

app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "uploads"))
);

app.use("/api/categories", categoryRouter);
app.use("/api/orders", orderRouter);
app.use("/api/addresses", addressRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/coupons", couponRouter);
app.use("/api/stock", stockRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/payments", paymentRouter);

export default app;
