import { API } from "./api";

export const SERVER = API.replace(/\/api\/?$/, "");

export const toSrc = (src) => {
  if (typeof src !== "string" || !src) return "";
  if (src.startsWith("blob:") || src.startsWith("http")) return src;
  return `${SERVER}${src}`;
};

export const getImages = (p) => {
  const raw = [p?.images, p?.image].flat(Infinity).filter(Boolean);
  return raw.filter((x) => typeof x === "string");
};

export const getThumb = (p) => toSrc(getImages(p)[0]);