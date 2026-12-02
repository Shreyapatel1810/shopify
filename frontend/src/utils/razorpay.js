import toast from "react-hot-toast";
import API_URL from "./api";

const loadScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

const post = async (path, body) => {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json() };
};

// Opens the Razorpay window. Resolves true only when the payment is verified.
export const payOrder = async (orderId) => {
  if (!(await loadScript())) {
    toast.error("Could not load the payment window. Check your internet.");
    return false;
  }

  const created = await post("/payments/razorpay/create", { orderId });
  if (!created.ok || !created.data.success) {
    toast.error(created.data.message || "Could not start the payment");
    return false;
  }
  const d = created.data;

  return new Promise((resolve) => {
    const rzp = new window.Razorpay({
      key: d.keyId,
      amount: d.amount,
      currency: d.currency,
      order_id: d.razorpayOrderId,
      name: d.storeName,
      description: "Order payment",
      prefill: d.prefill,
      theme: { color: "#2563eb" },
      handler: async (resp) => {
        try {
          const v = await post("/payments/razorpay/verify", { orderId, ...resp });
          if (v.ok && v.data.success) return resolve(true);
          toast.error(v.data.message || "Payment verification failed");
        } catch {
          toast.error("Could not confirm the payment. If money was deducted, it will update shortly.");
        }
        resolve(false);
      },
      modal: { ondismiss: () => resolve(false) },
    });

    rzp.on("payment.failed", (r) => toast.error(r.error?.description || "Payment failed"));
    rzp.open();
  });
};