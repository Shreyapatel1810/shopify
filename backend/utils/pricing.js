
export const getUnitPrice = (product, size) => {
  if (!product.sizes || product.sizes.length === 0) {
    return { price: Number(product.price) };
  }
  const match = product.sizes.find((s) => s.size === size);
  if (!match) {
    return { error: `${product.name} is not available in size ${size}` };
  }
  return { price: Number(match.price) };
};

export const getSizeStock = (product, size) => {
  if (!product.sizes || product.sizes.length === 0) {
    const stock = Number(product.stock || 0);
    const reserved = Number(product.reservedStock || 0);
    return { stock, reserved, available: Math.max(0, stock - reserved) };
  }
  const s = product.sizes.find((x) => x.size === size);
  if (!s) return { stock: 0, reserved: 0, available: 0 };
  const stock = Number(s.stock || 0);
  const reserved = Number(s.reservedStock || 0);
  return { stock, reserved, available: Math.max(0, stock - reserved) };
};