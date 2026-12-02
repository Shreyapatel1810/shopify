export const ALL_SIZES = ["S", "M", "L", "XL", "XXL"];

export const availableOf = (item) =>
  Math.max(0, Number(item?.stock || 0) - Number(item?.reservedStock || 0));

// Price for a product + size (falls back to product.price when it has no sizes)
export const getPrice = (product, size) => {
  if (!product?.sizes?.length) return Number(product?.price || 0);
  const row = product.sizes.find((s) => s.size === size);
  return Number(row ? row.price : product.price);
};

// Available units for a product + size
export const getAvailable = (product, size) => {
  if (!product?.sizes?.length) return availableOf(product);
  return availableOf(product.sizes.find((s) => s.size === size));
};