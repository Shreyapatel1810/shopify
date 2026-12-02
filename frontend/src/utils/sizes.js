export const ADULT_SIZES = ["S", "M", "L", "XL", "XXL"];
export const KID_SIZES = ["2-3Y", "4-5Y", "6-7Y", "8-9Y", "10-11Y", "12-13Y"];

export const isKidSlug = (slug) => /kid|child|boy|girl/i.test(String(slug || ""));
export const sizesFor = (slug) => (isKidSlug(slug) ? KID_SIZES : ADULT_SIZES);