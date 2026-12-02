

export const cartKey = (productId, size = "M") => `${productId}_${size}`;

export const parseCartKey = (key) => {
  const i = key.lastIndexOf("_");
  return { productId: key.slice(0, i), size: key.slice(i + 1) };
};