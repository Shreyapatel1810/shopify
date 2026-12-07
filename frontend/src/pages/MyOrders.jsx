import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import "./Checkout.css";
import API_URL from "../utils/api";
import { toSrc } from "../utils/imageUtils";
import useLiveOrders from "../hooks/useLiveOrders";
// Adjust this path to wherever you saved generateInvoice.js
import { generateInvoice } from "../components/Invoice/generateInvoice";

const STEPS = ["Placed", "In Progress", "Shipped", "Delivered"];
const STEP_LABEL = {
  Placed: "Confirmed",
  "In Progress": "Packing",
  Shipped: "Shipped",
  Delivered: "Delivered",
};

export default function MyOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState(null);
  const [refundRequestId, setRefundRequestId] = useState(null);

  const token = localStorage.getItem("token");

  const load = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/orders/my`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setOrders(data.orders);
      } else {
        toast.error(data.message || "Could not load orders");
      }
    } catch {
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      toast.error("Please log in to see your orders");
      navigate("/login");
      return;
    }

    load();
  }, [token, navigate, load]);


  useLiveOrders("order:status", ({ orderId, ...updates }) => {
    setOrders((previous) =>
      previous.map((order) =>
        String(order._id) === String(orderId)
          ? { ...order, ...updates }
          : order
      )
    );
  });


  useLiveOrders("order:payment", ({ orderId, ...updates }) => {
    setOrders((previous) =>
      previous.map((order) =>
        String(order._id) === String(orderId)
          ? {
            ...order,
            ...updates,
            paymentNote:
              updates.paymentNote ??
              updates.note ??
              order.paymentNote,
          }
          : order
      )
    );
  });

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this order?")) return;

    setCancelId(id);

    try {
      const response = await fetch(`${API_URL}/orders/${id}/cancel`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await response.json();

      if (!data.success) {
        return toast.error(data.message || "Could not cancel");
      }

      toast.success("Order cancelled");

      setOrders((previous) =>
        previous.map((order) =>
          String(order._id) === String(id)
            ? { ...order, ...data.order }
            : order
        )
      );
    } catch {
      toast.error("Server connection failed");
    } finally {
      setCancelId(null);
    }
  };

  const handleRefundRequest = async (id, status) => {
    const message =
      status === "Delivered"
        ? "Do you want to request a return/refund for this delivered order?"
        : "Do you want to request a refund for this cancelled order?";

    if (!window.confirm(message)) return;

    setRefundRequestId(id);

    try {
      const response = await fetch(
        `${API_URL}/orders/${id}/refund-request`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({}),
        }
      );

      const data = await response.json();

      if (!data.success) {
        return toast.error(data.message || "Could not request refund");
      }

      toast.success("Refund request submitted");

      setOrders((previous) =>
        previous.map((order) =>
          String(order._id) === String(id)
            ? {
              ...order,
              ...data.order,
              refundStatus: data.order?.refundStatus || "pending",
            }
            : order
        )
      );
    } catch {
      toast.error("Server connection failed");
    } finally {
      setRefundRequestId(null);
    }
  };

  // Download a PDF invoice for one order
  const handleInvoice = (order) => {
    try {
      generateInvoice(order);
      toast.success("Invoice downloaded");
    } catch (error) {
      console.error("Invoice error:", error);
      toast.error("Could not generate invoice");
    }
  };

  if (loading) {
    return (
      <div className="checkout container checkout-empty">
        <p>Loading your orders...</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="checkout container checkout-empty">
        <h1>No orders yet</h1>
        <Link to="/" className="btn btn-primary">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="checkout container">
      <h1>My Orders ({orders.length})</h1>

      {orders.map((order) => {
        const canRequestRefund =
          ["BANK_TRANSFER", "ONLINE"].includes(order.paymentMethod) &&
          order.paymentStatus === "paid" &&
          ["Cancelled", "Delivered"].includes(order.status) &&
          (!order.refundStatus || order.refundStatus === "none");

        const cancelled = order.status === "Cancelled";
        const stepIndex = STEPS.indexOf(order.status);

        // Show the invoice button for every order except cancelled ones.
        // To allow it only after delivery, use: order.status === "Delivered"
        const canDownloadInvoice = !cancelled;

        return (
          <div key={order._id} className="order-card">
            {/* ORDER HEADER */}
            <div className="order-card-head">
              <div>
                <strong>
                  #{order._id.slice(-6).toUpperCase()}
                </strong>

                <small>
                  {" "}· {new Date(order.createdAt).toLocaleDateString("en-IN")}
                </small>
              </div>

              <span
                className={`status status-${order.status
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`}
              >
                {order.status}
              </span>
            </div>

            {/* ORDER TRACKER */}
            <div className="ot">
              {cancelled ? (
                <p className="ot-cancelled">This order was cancelled.</p>
              ) : (
                <ol className="ot-steps" aria-label="Order progress">
                  {STEPS.map((s, i) => (
                    <li
                      key={s}
                      className={i <= stepIndex ? "done" : ""}
                      aria-current={i === stepIndex ? "step" : undefined}
                    >
                      <span className="ot-dot">
                        {i < stepIndex || order.status === "Delivered" ? "✓" : i + 1}
                      </span>
                      <span className="ot-label">{STEP_LABEL[s]}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {order.items.map((item) => (
              <div key={item._id} className="checkout-item">
                <img src={toSrc(item.image)} alt={item.name} />

                <div>
                  <p className="checkout-item-name">{item.name}</p>

                  <small>
                    Size {item.size || "M"} · Qty {item.quantity} × ₹
                    {Number(item.price).toFixed(2)}
                  </small>
                </div>

                <p>
                  ₹{(item.price * item.quantity).toFixed(2)}
                </p>
              </div>
            ))}

            <div className="order-card-foot">
              <div>
                <p>
                  Total{" "}
                  <strong>
                    ₹{Number(order.totalAmount).toFixed(2)}
                  </strong>
                </p>

                {order.discount > 0 && (
                  <small>
                    Saved ₹{Number(order.discount).toFixed(2)}
                    {" "}with {order.couponCode}
                  </small>
                )}
              </div>
            </div>

            <div className="order-extra-info">
              <p>
                <strong>Payment method:</strong>{" "}
                {order.paymentMethod}
              </p>

              <p>
                <strong>Payment status:</strong>{" "}
                {order.paymentStatus || "Pending"}
              </p>

              {order.paymentReference && (
                <p>
                  <strong>Payment reference:</strong>{" "}
                  {order.paymentReference}
                </p>
              )}

              {order.paymentNote && (
                <p>
                  <strong>Payment note:</strong>{" "}
                  {order.paymentNote}
                </p>
              )}
            </div>

            {order.inventoryStatus && (
              <div className="order-extra-info">
                <p>
                  <strong>Stock status:</strong>{" "}
                  {order.inventoryStatus === "reserved"
                    ? "Reserved"
                    : order.inventoryStatus === "deducted"
                      ? "Deducted"
                      : order.inventoryStatus === "released"
                        ? "Released back to available stock"
                        : "Awaiting"}
                </p>
              </div>
            )}

            {order.refundStatus && order.refundStatus !== "none" && (
              <div className="order-extra-info">
                <p>
                  <strong>Refund status:</strong>{" "}
                  {order.refundStatus === "pending"
                    ? "Refund requested - waiting for admin"
                    : order.refundStatus === "refunded"
                      ? order.paymentMethod === "ONLINE"
                        ? "Razorpay refund initiated"
                        : "Refund completed"
                      : order.refundStatus}
                </p>

                {order.refundReference && (
                  <p>
                    <strong>Refund reference:</strong>{" "}
                    {order.refundReference}
                  </p>
                )}

                {order.refundNote && (
                  <p>
                    <strong>Refund note:</strong>{" "}
                    {order.refundNote}
                  </p>
                )}

                {order.refundedAt && (
                  <p>
                    <strong>Refund date:</strong>{" "}
                    {new Date(order.refundedAt).toLocaleDateString("en-IN")}
                  </p>
                )}
              </div>
            )}
            <div className="order-card-foot">
              {canDownloadInvoice && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleInvoice(order)}
                >
                  Download Invoice
                </button>
              )}

              {order.status === "Placed" && (
                <button
                  type="button"
                  className="btn btn-dark"
                  disabled={cancelId === order._id}
                  onClick={() => handleCancel(order._id)}
                >
                  {cancelId === order._id
                    ? "Cancelling..."
                    : "Cancel order"}
                </button>
              )}

              {canRequestRefund && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={refundRequestId === order._id}
                  onClick={() =>
                    handleRefundRequest(order._id, order.status)
                  }
                >
                  {refundRequestId === order._id
                    ? "Submitting..."
                    : "Request Refund"}
                </button>
              )}

              {order.refundStatus === "pending" && (
                <button
                  type="button"
                  className="btn btn-dark"
                  disabled
                >
                  Refund Requested
                </button>
              )}

              {order.refundStatus === "refunded" && (
                <button
                  type="button"
                  className="btn btn-dark"
                  disabled
                >
                  Refunded
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}