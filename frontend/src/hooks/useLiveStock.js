import { useEffect, useRef } from "react";

export default function useLiveStock(handler) {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    const fn = (e) => ref.current(e.detail);
    window.addEventListener("product:stock", fn);
    return () => window.removeEventListener("product:stock", fn);
  }, []);
}