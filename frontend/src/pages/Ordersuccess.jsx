
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import API_URL from "../utils/api";
import { toSrc } from "../utils/imageUtils";
import { payOrder } from "../utils/razorpay";

import "./Ordersuccess.css";

const STEPS = ["Placed", "In Progress", "Shipped", "Delivered"];

const STEP_LABEL = {
  Placed: "Confirmed",
  "In Progress": "Packing",
  Shipped: "Shipped",
  Delivered: "Delivered",
};

const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const paymentInfo = (order) => {
  if (order.paymentMethod === "ONLINE") {
    return order.paymentStatus === "paid"
      ? {
          tone: "ok",
          title: "Payment successful",
          text: "Your online payment has been received.",
        }
      : {
          tone: "warn",
          title: "Payment pending",
          text: "Complete your payment to confirm your order.",
        };
  }

  if (order.paymentMethod === "COD") {
    return {
      tone: "info",
      title: "Cash on Delivery",
      text:
        order.paymentStatus === "paid"
          ? "Payment has been received."
          : "Pay when your order is delivered.",
    };
  }

  if (order.paymentStatus === "paid") {
    return {
      tone: "ok",
      title: "Payment confirmed",
      text: "Your bank transfer has been accepted.",
    };
  }

  if (order.paymentStatus === "failed") {
    return {
      tone: "bad",
      title: "Payment failed",
      text:
        order.paymentNote ||
        "We could not verify your transfer. Please contact the store.",
    };
  }

  return {
    tone: "warn",
    title: "Waiting for confirmation",
    text: "We will confirm your payment soon. Your order ships after that.",
  };
};

export default function Ordersuccess() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let active = true;

    const loadOrder = async () => {
      try {
        const res = await fetch(`${API_URL}/orders/${id}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.message || "Order not found");
        }

        if (active) setOrder(data.order);
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load your order");
        }
      }
    };

    loadOrder();

    return () => {
      active = false;
    };
  }, [id]);

  const retryPay = async () => {
    if (!order || paying) return;

    try {
      setPaying(true);
      const paid = await payOrder(order._id);

      if (paid) {
        window.location.reload();
      }
    } catch (err) {
      console.error("Payment retry failed:", err);
    } finally {
      setPaying(false);
    }
  };

  if (error) {
    return (
      <div className="os-page os-state">
        <div className="os-state-icon os-state-error">!</div>
        <span className="os-eyebrow">ORDER DETAILS</span>
        <h1>Something went wrong</h1>
        <p>{error}</p>
        <Link to="/" className="os-primary-btn">
          Continue shopping
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="os-page os-state">
        <div className="os-loader" />
        <p>Preparing your order details...</p>
      </div>
    );
  }

  const payment = paymentInfo(order);
  const cancelled = order.status === "Cancelled";
  const stepIndex = STEPS.indexOf(order.status);
  const address = order.address || {};
  const shortId = String(order._id).slice(-6).toUpperCase();

  const itemCount = (order.items || []).reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <main className="os-page">
      <div className="os-container">

        {/* Confirmation header */}
        <section className="os-hero">
          <div className="os-success-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M5 12.5l4.5 4.5L19 7.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <span className="os-eyebrow">THANK YOU FOR SHOPPING WITH US</span>

          <h1>
            Your order is <em>confirmed.</em>
          </h1>

          <p className="os-hero-description">
            We've received your order and we're getting everything ready for you.
          </p>

          <div className="os-order-meta">
            <span>ORDER #{shortId}</span>
            <span className="os-meta-divider" />
            <span>{orderDate}</span>
          </div>
        </section>

        {/* Order tracking */}
        <section className="os-tracker os-panel">
          <div className="os-section-heading">
            <div>
              <span className="os-small-label">YOUR ORDER</span>
              <h2>Order progress</h2>
            </div>
            <span className={`os-status-tag ${cancelled ? "cancelled" : ""}`}>
              {cancelled ? "Cancelled" : order.status}
            </span>
          </div>

          {cancelled ? (
            <div className="os-cancel-message">
              This order has been cancelled.
            </div>
          ) : (
            <ol className="os-steps">
              {STEPS.map((step, index) => {
                const done = index <= stepIndex;

                return (
                  <li
                    key={step}
                    className={done ? "done" : ""}
                  >
                    <span className="os-step-circle">
                      {done ? "✓" : index + 1}
                    </span>
                    <span className="os-step-text">
                      {STEP_LABEL[step]}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Main content */}
        <div className="os-layout">

          {/* Products and bill */}
          <section className="os-panel os-products-panel">
            <div className="os-section-heading">
              <div>
                <span className="os-small-label">ORDER SUMMARY</span>
                <h2>Your items <span>({itemCount})</span></h2>
              </div>
            </div>

            <div className="os-items">
              {(order.items || []).map((item, index) => (
                <div className="os-item" key={item._id || index}>
                  <div className="os-item-image">
                    <img
                      src={toSrc(item.image)}
                      alt={item.name}
                    />
                  </div>

                  <div className="os-item-details">
                    <h3>{item.name}</h3>
                    <p>Size: {item.size || "Standard"}</p>
                    <p>Quantity: {item.quantity}</p>
                    <span>{money(item.price)} each</span>
                  </div>

                  <strong className="os-item-total">
                    {money(item.price * item.quantity)}
                  </strong>
                </div>
              ))}
            </div>

            {/* Bill details */}
            <div className="os-bill">
              <div>
                <span>Subtotal</span>
                <strong>{money(order.itemsTotal)}</strong>
              </div>

              {order.discount > 0 && (
                <div className="os-discount">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                  <strong>− {money(order.discount)}</strong>
                </div>
              )}

              <div>
                <span>Shipping</span>
                <strong>
                  {order.shippingFee > 0
                    ? money(order.shippingFee)
                    : "Complimentary"}
                </strong>
              </div>

              <div className="os-grand-total">
                <span>Total amount</span>
                <strong>{money(order.totalAmount)}</strong>
              </div>
            </div>
          </section>

          {/* Right column */}
          <aside className="os-sidebar">

            {/* Delivery address */}
            <section className="os-panel">
              <div className="os-section-heading">
                <div>
                  <span className="os-small-label">DELIVERY DETAILS</span>
                  <h2>Delivering to</h2>
                </div>
                <span className="os-heading-icon">⌖</span>
              </div>

              <address className="os-address">
                <strong>{address.fullName}</strong>
                <span>{address.line1}</span>
                {address.line2 && <span>{address.line2}</span>}
                <span>
                  {address.city}, {address.state} - {address.pincode}
                </span>
                <span className="os-phone">Phone: {address.phone}</span>
              </address>
            </section>

            {/* Payment details */}
            <section className="os-panel">
              <div className="os-section-heading">
                <div>
                  <span className="os-small-label">PAYMENT DETAILS</span>
                  <h2>Payment</h2>
                </div>
                <span className="os-heading-icon">₹</span>
              </div>

              <p className="os-payment-method">
                {order.paymentMethod === "COD"
                  ? "Cash on Delivery"
                  : order.paymentMethod === "ONLINE"
                    ? "Online payment"
                    : "Bank transfer"}
              </p>

              <div className={`os-payment-status ${payment.tone}`}>
                <span className="os-payment-indicator" />
                <div>
                  <strong>{payment.title}</strong>
                  <p>{payment.text}</p>
                </div>
              </div>

              {order.paymentMethod === "ONLINE" &&
                order.paymentStatus !== "paid" &&
                !cancelled && (
                  <button
                    type="button"
                    className="os-pay-button"
                    onClick={retryPay}
                    disabled={paying}
                  >
                    {paying
                      ? "Opening payment..."
                      : `Pay ${money(order.totalAmount)} now`}
                  </button>
                )}
            </section>

          </aside>
        </div>

        {/* Bottom actions */}
        <section className="os-footer">
          <p>Thank you for choosing us. We hope you love your purchase.</p>

          <div className="os-actions">
            <Link to="/my-orders" className="os-primary-btn">
              View my orders
            </Link>

            <Link to="/" className="os-secondary-btn">
              Continue shopping <span>→</span>
            </Link>
          </div>
        </section>

      </div>
    </main>
  );
}
