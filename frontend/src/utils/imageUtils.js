import { API } from "./api";

export const SERVER = API.replace(/\/api\/?$/, "");

export const toSrc = (src) => {
  if (!src || typeof src !== "string") return "";
  if (/^(https?:)?\/\//.test(src) || src.startsWith("data:") || src.startsWith("blob:")) return src;
   return `${SERVER}${src}`;
};


export const getImages = (p) => {
  const raw = [p?.images, p?.image].flat(Infinity).filter(Boolean);
  return raw.filter((x) => typeof x === "string");
};

export const getThumb = (p) => toSrc(getImages(p)[0]);