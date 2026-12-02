import { useEffect, useRef } from "react";

export default function useLiveOrders(event, handler) {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    const fn = (e) => ref.current(e.detail);
    window.addEventListener(event, fn);
    return () => window.removeEventListener(event, fn);
  }, [event]);
}