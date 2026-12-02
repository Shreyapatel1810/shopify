import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { connectSocket, disconnectSocket } from "../utils/socket";

export default function useAdminSocket() {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const socket = connectSocket("admin");

    const push = (text) =>
      setNotifications((prev) =>
        [{ id: Date.now() + Math.random(), text }, ...prev].slice(0, 20)
      );
    const refresh = () => window.dispatchEvent(new Event("admin:refresh"));
    const shortId = (id) => id.slice(-6).toUpperCase();

    socket.on("order:new", ({ orderId, customer, total, method }) => {
      const how = method === "BANK_TRANSFER" ? " · bank transfer, verify the payment" : "";
      const text = `New order #${shortId(orderId)} from ${customer} (₹${total})${how}`;
      toast.success(text);
      push(text);
      refresh();
    });

    socket.on("order:cancelled", ({ orderId, customer }) => {
      const text = `Order #${shortId(orderId)} cancelled by ${customer}`;
      toast.error(text);
      push(text);
      refresh();
    });

    socket.on("payment:submitted", ({ orderId, customer, reference }) => {
      const text = `${customer} sent payment reference ${reference} for order #${shortId(orderId)}`;
      toast(text, { icon: "🏦" });
      push(text);
      refresh();
    });

    socket.on("stock:low", ({ name, stock }) => {
      const text = `Low stock: ${name} has ${stock} left`;
      toast(text, { icon: "⚠️" });
      push(text);
    });

    socket.on("order:updated", (data) => {
      window.dispatchEvent(new CustomEvent("admin:order-updated", { detail: data }));
    });

    socket.on("product:stock", refresh);

    return () => disconnectSocket("admin");
  }, []);

  return { notifications, clear: () => setNotifications([]) };
}