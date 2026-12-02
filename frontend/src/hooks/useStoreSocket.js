import { useEffect } from "react";
import toast from "react-hot-toast";
import { connectSocket, disconnectSocket } from "../utils/socket";

const label = (s) => (s === "Placed" ? "Confirmed" : s);  
const shortId = (id) => String(id).slice(-6).toUpperCase();

export default function useStoreSocket(currentUser) {
  useEffect(() => {
    const socket = connectSocket("user");

    socket.on("product:stock", (data) => {
      window.dispatchEvent(new CustomEvent("product:stock", { detail: data }));
    });

    socket.on("order:status", (data) => {
      toast.success(`Order #${shortId(data.orderId)} is now ${label(data.status)}`);
      window.dispatchEvent(new CustomEvent("order:status", { detail: data }));
    });

    socket.on("order:payment", (data) => {
      const id = shortId(data.orderId);
      if (data.paymentStatus === "paid") {
        toast.success(`Payment confirmed for order #${id}`);
      } else if (data.paymentStatus === "failed") {
        toast.error(
          `We could not confirm the payment for order #${id}${data.note ? `: ${data.note}` : ""}`
        );
      }
      window.dispatchEvent(new CustomEvent("order:payment", { detail: data }));
    });

    return () => disconnectSocket("user");
  }, [currentUser]);
}