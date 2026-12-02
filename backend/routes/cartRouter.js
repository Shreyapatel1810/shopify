
import express from 'express';

import {
    getCart,
    addToCart,
    removeFromCart,
    updateCart,
    clearCart
} from '../controller/cartController.js';

import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get("/", getCart);

router.post("/add", addToCart);

router.patch("/update/:productId", updateCart);

router.delete("/remove/:productId", removeFromCart);

router.delete("/clear", clearCart);

export default router;
