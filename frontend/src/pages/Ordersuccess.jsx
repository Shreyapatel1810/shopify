import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import API_URL from "../utils/api";
import { toSrc } from "../utils/imageUtils";
import "./Ordersuccess.css";
import { payOrder } from "../utils/razorpay";

const STEPS = ["Placed", "In Progress", "Shipped", "Delivered"];
const STEP_LABEL = { Placed: "Confirmed", "In Progress": "Packing", Shipped: "Shipped", Delivered: "Delivered" };

const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const paymentInfo = (o) => {
   if (o.paymentMethod === "ONLINE") {
    return o.paymentStatus === "paid"
      ? { tone: "ok", title: "Paid online", text: "Your payment was received." }
      : { tone: "warn", title: "Payment pending", text: "Your payment is not complete yet. Pay now to confirm your order." };
  }
  if (o.paymentStatus === "paid")
    return { tone: "ok", title: "Payment confirmed", text: "Your bank transfer has been accepted." };
  if (o.paymentStatus === "failed")
    return { tone: "bad", title: "Payment failed", text: o.paymentNote || "We could not verify your transfer. Please contact the store." };
  return { tone: "warn", title: "Waiting for confirmation", text: "We will confirm your payment soon. Your order ships after that." };
};

export default function Ordersuccess() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
    const [paying, setPaying] = useState(false);

  const retryPay = async () => {
    setPaying(true);
    const paid = await payOrder(order._id);
    setPaying(false);
    if (paid) window.location.reload();
  };

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/orders/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        const d = await res.json();
        if (!d.success) throw new Error(d.message || "Order not found");
        setOrder(d.order);
      } catch (e) {
        setError(e.message || "Could not load your order");
      }
    };
    load();
  }, [id]);

  if (error) {
    return (
      <div className="os container os-center">
        <h1>Something went wrong</h1>
        <p>{error}</p>
        <Link to="/" className="btn btn-primary">Continue shopping</Link>
      </div>
    );
  }
  if (!order) return <p className="container os-center">Loading your order...</p>;

  const pay = paymentInfo(order);
  const cancelled = order.status === "Cancelled";
  const stepIndex = STEPS.indexOf(order.status);
  const a = order.address || {};
  const shortId = String(order._id).slice(-6).toUpperCase();

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(order.paymentReference);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="os container">
      {/* header */}
      <div className="os-hero">
        <div className="os-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30">
            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor"
              strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1>Thank you! Your order is placed</h1>
        <p>
          Order <strong>#{shortId}</strong> · {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          {" "}· Total <strong>{money(order.totalAmount)}</strong>
        </p>
      </div>

      {/* tracker */}
      <div className="os-card">
        {cancelled ? (
          <p className="os-cancelled">This order was cancelled.</p>
        ) : (
          <ol className="os-steps">
            {STEPS.map((s, i) => (
              <li key={s} className={i <= stepIndex ? "done" : ""}>
                <span className="os-dot">{i < stepIndex || order.status === "Delivered" ? "✓" : i + 1}</span>
                <span className="os-step-label">{STEP_LABEL[s]}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="os-grid">
        {/* items */}
        <div className="os-card">
          <h2>Items ({order.items.reduce((n, i) => n + i.quantity, 0)})</h2>

          {order.items.map((it, idx) => (
            <div key={idx} className="os-item">
              <img src={toSrc(it.image)} alt={it.name} />
              <div className="os-item-info">
                <p className="os-item-name">{it.name}</p>
                <small>Size {it.size} · Qty {it.quantity} × {money(it.price)}</small>
              </div>
              <p className="os-item-total">{money(it.price * it.quantity)}</p>
            </div>
          ))}

          <div className="os-sum">
            <div><span>Subtotal</span><span>{money(order.itemsTotal)}</span></div>
            {order.discount > 0 && (
              <div className="os-discount">
                <span>Discount ({order.couponCode})</span>
                <span>− {money(order.discount)}</span>
              </div>
            )}
            <div><span>Shipping</span><span>{order.shippingFee > 0 ? money(order.shippingFee) : "Free"}</span></div>
            <div className="os-total"><span>Total</span><span>{money(order.totalAmount)}</span></div>
          </div>
        </div>

        {/* side column */}
        <div className="os-side">
          <div className="os-card">
            <h2>Delivering to</h2>
            <address className="os-address">
              <strong>{a.fullName}</strong>
              <span>{a.line1}{a.line2 ? `, ${a.line2}` : ""}</span>
              <span>{a.city}, {a.state} - {a.pincode}</span>
              <span>Phone: {a.phone}</span>
            </address>
          </div>

          <div className="os-card">
            <h2>Payment</h2>
            <p className="os-method">
              {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod === "ONLINE" ? "Online payment" : "Bank transfer"}
            </p>
            <div className={`os-pay os-pay-${pay.tone}`}>
              <strong>{pay.title}</strong>
              <span>{pay.text}</span>
            </div>

            {order.paymentMethod === "ONLINE" && order.paymentStatus !== "paid" && order.status !== "Cancelled" && (
  <button type="button" className="btn btn-primary" style={{ marginTop: 12, width: "100%" }}
    onClick={retryPay} disabled={paying}>
    {paying ? "Opening..." : `Pay ${money(order.totalAmount)} now`}
  </button>
)}
          </div>
        </div>
      </div>

      <div className="os-actions">
        <Link to="/my-orders" className="btn btn-primary">View my orders</Link>
        <Link to="/" className="btn btn-dark">Continue shopping</Link>
      </div>
    </div>
  );
}