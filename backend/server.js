import express from 'express';
import cors from 'cors';
import path from 'path';
import http from 'http';
import dotenv from 'dotenv';
import authRouter from './routes/authRouter.js'
import cartRouter from './routes/cartRouter.js'
import productRouter from './routes/productRouter.js'
import connectDB from './config/db.js';
import userRouter from './routes/userRouter.js'
import categoryRouter from './routes/categoryRouter.js'
import { seedCategories } from './controller/categoryController.js';
import orderRouter from './routes/orderRouter.js';
import addressRouter from './routes/addressRouter.js'
import { initSocket } from './socket.js';
import wishlistRouter from './routes/wishlistRouter.js'
import couponRouter from './routes/couponRouter.js'
import stockRouter from './routes/stockRouter.js'
import settingsRouter from './routes/settingsRouter.js'
import paymentRouter from "./routes/paymentRouter.js";
import { razorpayWebhook } from "./controller/paymentController.js";

dotenv.config();
console.log("Razorpay key:", process.env.RAZORPAY_KEY_ID, "| secret set:", !!process.env.RAZORPAY_KEY_SECRET);
console.log("JWT secret loaded:", !!process.env.JWT_SECRET);

const app = express();

app.use(cors());

app.post("/api/payments/razorpay/webhook", express.raw({ type: "application/json" }), razorpayWebhook);

app.use(express.json());

app.get("/", (req, res) => {
    res.send("Backend server is running");
})

app.get("/users", (req, res) => {
    res.json([
        { name: "shreya", email: "shreya@gmail.com" }
    ])
});

app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/cart', cartRouter);
app.use('/api/products', productRouter);
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use('/api/categories', categoryRouter)
app.use('/api/orders', orderRouter)
app.use('/api/addresses', addressRouter);
app.use('/api/wishlist',wishlistRouter);
app.use('/api/coupons',couponRouter);
app.use('/api/stock',stockRouter);
app.use('/api/settings',settingsRouter);
app.use("/api/payments", paymentRouter);

const PORT = process.env.PORT || 5000;


const server = http.createServer(app);
initSocket(server);

connectDB().then(async () => {
    await seedCategories();
    server.listen(PORT, () => {
        console.log(`server running on port ${PORT}`);
    })
}).catch((error) => {
    console.error("db connection failed", error);
})