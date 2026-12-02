export const ADULT_SIZES = ["S", "M", "L", "XL", "XXL"];
export const KID_SIZES = ["2-3Y", "4-5Y", "6-7Y", "8-9Y", "10-11Y", "12-13Y"];
export const ALL_SIZES = [...ADULT_SIZES, ...KID_SIZES];

export const isKidSlug = (slug) => /kid|child|boy|girl/i.test(String(slug || ""));

// slug missing -> accept anything valid
export const sizesForCategory = (slug) => {
  if (!slug) return ALL_SIZES;
  return isKidSlug(slug) ? KID_SIZES : ADULT_SIZES;
};