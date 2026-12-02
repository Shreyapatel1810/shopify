import Cart, { SIZES } from '../models/Cart.js'      
import Product from '../models/Product.js'
import { getUnitPrice, getSizeStock } from '../utils/pricing.js'

const MAX_QTY = 10;                                   

const getOrCreateCart = async (userId) => {
    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
        cart = await Cart.create({ user: userId, items: [] });
    }
    return cart;
};

export const getCart = async (req, res) => {
    try {
        const cart = await getOrCreateCart(req.user.id);
        res.status(200).json({ message: "Cart fetched successfully", cart });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const addToCart = async (req, res) => {
    try {
        const productId = String(req.body.productId || "").trim();
        const size = String(req.body.size || "").trim();          

        if (!productId) {
            return res.status(400).json({ message: "Invalid productId" });
        }
        if (!SIZES.includes(size)) {                              
            return res.status(400).json({ message: "Please select a size" });
        }

        const product = await Product.findById(productId).catch(() => null);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        const cart = await getOrCreateCart(req.user.id);

        const existingItem = cart.items.find(
            (item) => item.productId === productId && item.size === size   
        );

        // NEW: stock is per product, so count every size of it
       const { available } = getSizeStock(product, size);
const inCartSameSize = existingItem ? existingItem.quantity : 0;

if (inCartSameSize + 1 > available) {
    return res.status(400).json({
        message: available <= 0
            ? `Size ${size} is out of stock`
            : `Only ${available} available in size ${size}`,
    });
}
        if (existingItem && existingItem.quantity >= MAX_QTY) {
            return res.status(400).json({
                message: `You can order up to ${MAX_QTY} of this item`,
            });
        }

        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.items.push({ productId, size, quantity: 1 });     // CHANGED
        }

        await cart.save();
        res.status(200).json({ message: "Product added to cart", cart });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updateCart = async (req, res) => {
    try {
        const productId = String(req.params.productId || "").trim();
        const size = String(req.body.size || "").trim();           // NEW
        const quantity = Number(req.body.quantity);

        if (!productId || !SIZES.includes(size) ||                  // CHANGED
            !Number.isSafeInteger(quantity) || quantity < 0) {
            return res.status(400).json({
                message: "Invalid product ID, size or quantity"
            });
        }

        const cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const existingItem = cart.items.find(
            (item) => item.productId === productId && item.size === size   // CHANGED
        );
        if (!existingItem) {
            return res.status(404).json({ message: "Product not found in cart" });
        }

        if (quantity === 0) {
            cart.items = cart.items.filter(
                (item) => !(item.productId === productId && item.size === size)  // CHANGED
            );
        } else {
            existingItem.quantity = Math.min(quantity, MAX_QTY);   // CHANGED
        }

        await cart.save();
        res.status(200).json({ message: "Cart updated successfully", cart });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const removeFromCart = async (req, res) => {
    try {
        const productId = String(req.params.productId || "").trim();
        const size = String(req.query.size || "").trim();          // NEW (optional)

        if (!productId) {
            return res.status(400).json({ message: "Invalid product ID" });
        }

        const cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        cart.items = cart.items.filter((item) =>
            size
                ? !(item.productId === productId && item.size === size)  // one size
                : item.productId !== productId                            // all sizes
        );

        await cart.save();
        res.status(200).json({ message: "Product removed from cart", cart });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const clearCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        cart.items = [];
        await cart.save();
        res.status(200).json({ message: "Cart cleared successfully", cart });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};