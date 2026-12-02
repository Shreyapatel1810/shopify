import Product from "../models/Product.js";

// Each line: { product, size, quantity }
const group = (items) => {
  const map = new Map();
  for (const it of items) {
    const key = `${it.product}|${it.size || ""}`;
    const prev = map.get(key);
    map.set(key, {
      product: it.product,
      size: it.size,
      qty: (prev?.qty || 0) + Number(it.quantity),
    });
  }
  return [...map.values()];
};

const applyLine = async (line, { stock = 0, reserved = 0 }) => {
  const { product, size, qty } = line;
  const sized = await Product.exists({ _id: product, "sizes.0": { $exists: true } });

  const guard = {};
  if (stock < 0) guard.stock = { $gte: qty };
  if (reserved < 0) guard.reservedStock = { $gte: qty };

  const dStock = stock * qty;
  const dReserved = reserved * qty;

  let res;
  if (sized) {
    res = await Product.updateOne(
      { _id: product, sizes: { $elemMatch: { size, ...guard } } },
      {
        $inc: {
          stock: dStock,
          reservedStock: dReserved,
          "sizes.$[s].stock": dStock,
          "sizes.$[s].reservedStock": dReserved,
        },
      },
      { arrayFilters: [{ "s.size": size }] }
    );
  } else {
    res = await Product.updateOne(
      { _id: product, ...guard },
      { $inc: { stock: dStock, reservedStock: dReserved } }
    );
  }
  if (res.modifiedCount !== 1) {
    throw new Error("Stock update failed: insufficient stock or product changed");
  }
};

const applyAll = async (items, delta) => {
  const lines = group(items);
  const done = [];
  try {
    for (const line of lines) {
      await applyLine(line, delta);
      done.push(line);
    }
  } catch (err) {
    for (const line of done) {
      await applyLine(line, { stock: -(delta.stock || 0), reserved: -(delta.reserved || 0) }).catch(
        (e) => console.error("stock rollback error:", e.message)
      );
    }
    throw err;
  }
};

export const reserveStock         = (items) => applyAll(items, { reserved: +1 });
export const releaseReservedStock = (items) => applyAll(items, { reserved: -1 });
export const consumeReservedStock = (items) => applyAll(items, { stock: -1, reserved: -1 });
export const deductStock          = (items) => applyAll(items, { stock: -1 });
export const restoreStock         = (items) => applyAll(items, { stock: +1 });