import Product from "../models/Product.js";
import { emitToAll } from "../socket.js";

const toAvailable = (item) =>
  Math.max(0, Number(item.stock || 0) - Number(item.reservedStock || 0));

export const getStockProducts = async (req, res) => {
  try {
    const products = await Product.find({})
      .select("name image category stock reservedStock price sizes")
      .sort({ name: 1 });

    const inventory = products.map((product) => {
      const obj = product.toObject();
      const stock = Number(obj.stock || 0);
      const reservedStock = Number(obj.reservedStock || 0);

      return {
        ...obj,
        stock,
        reservedStock,
        availableStock: Math.max(0, stock - reservedStock),
        sizes: (obj.sizes || []).map((s) => ({
          ...s,
          stock: Number(s.stock || 0),
          reservedStock: Number(s.reservedStock || 0),
          availableStock: toAvailable(s),
        })),
      };
    });

    res.json({ success: true, products: inventory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateStock = async (req, res) => {
  try {
    const stock = Number(req.body.stock);
    const size = String(req.body.size || "").trim();

    if (!Number.isSafeInteger(stock) || stock < 0) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a valid non-negative whole number",
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.sizes.length > 0) {
      // ---------- sized product: update one size ----------
      const row = product.sizes.find((s) => s.size === size);
      if (!row) {
        return res.status(400).json({
          success: false,
          message: "Choose a valid size",
        });
      }

      const rowReserved = Number(row.reservedStock || 0);
      if (stock < rowReserved) {
        return res.status(400).json({
          success: false,
          message: `Size ${size}: stock cannot be less than reserved stock (${rowReserved})`,
        });
      }

      const delta = stock - Number(row.stock || 0);

      // Applies only if this size still has the values we just read
      const result = await Product.updateOne(
        {
          _id: product._id,
          sizes: {
            $elemMatch: {
              size,
              stock: row.stock,
              reservedStock: row.reservedStock,
            },
          },
        },
        { $inc: { stock: delta, "sizes.$[s].stock": delta } },
        { arrayFilters: [{ "s.size": size }] }
      );

      if (result.modifiedCount !== 1 && delta !== 0) {
        return res.status(409).json({
          success: false,
          message: "Stock changed while saving. Refresh and try again.",
        });
      }
    } else {
      // ---------- product without sizes (your original logic) ----------
      const reservedStock = Number(product.reservedStock || 0);

      if (stock < reservedStock) {
        return res.status(400).json({
          success: false,
          message: `Stock cannot be less than reserved stock (${reservedStock})`,
        });
      }

      product.stock = stock;
      await product.save();
    }

    const fresh = await Product.findById(product._id).lean();
    const freshStock = Number(fresh.stock || 0);
    const freshReserved = Number(fresh.reservedStock || 0);
    const availableStock = Math.max(0, freshStock - freshReserved);

    try {
      emitToAll("product:stock", {
        productId: String(fresh._id),
        stock: freshStock,
        reservedStock: freshReserved,
        availableStock,
        sizes: fresh.sizes || [],
      });
    } catch (err) {
      console.error("socket emit error:", err.message);
    }

    res.json({
      success: true,
      message: "Stock updated successfully",
      product: {
        _id: fresh._id,
        name: fresh.name,
        stock: freshStock,
        reservedStock: freshReserved,
        availableStock,
        sizes: fresh.sizes || [],
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};