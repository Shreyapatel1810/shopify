import React, { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import API_URL from "../../utils/api";
import { toSrc } from "../../utils/imageUtils";
import { pageList } from "../../utils/pageList";
import useLiveOrders from "../../hooks/useLiveOrders";
import "./ProductList.css";
import "./AdminTables.css";

const PAGE_SIZE = 10;

const STATUSES = ["Placed", "In Progress", "Shipped", "Delivered", "Cancelled"];

const NEXT = {
  Placed: ["In Progress", "Cancelled"],
  "In Progress": ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

const statusLabel = (s) => (s === "Placed" ? "Confirmed" : s);
const statusClass = (s) => String(s).toLowerCase().replace(/\s+/g, "-");

const TAB_LABEL = {
  All: "All",
  Verify: "To verify",
  Refund: "To refund",
  Refunded: "Refunded",
};
const tabLabel = (s) => TAB_LABEL[s] || statusLabel(s);

const PAY_METHOD = {
  COD: "Cash on delivery",
  BANK_TRANSFER: "Bank transfer",
  ONLINE: "Online payment",
};

// a bank transfer waiting for you to check it
const isBankPending = (o) =>
  o.paymentMethod === "BANK_TRANSFER" &&
  o.paymentStatus === "pending" &&
  o.status !== "Cancelled";

// a refund the customer has requested and you still have to complete
// (the server only allows a refund after the customer requests it)
const needsRefund = (o) =>
  ["BANK_TRANSFER", "ONLINE"].includes(o.paymentMethod) &&
  o.paymentStatus === "paid" &&
  o.refundStatus === "pending" &&
  ["Cancelled", "Delivered"].includes(o.status);

const payText = (o) => {
  if (o.refundStatus === "refunded") return "Refunded";
  if (needsRefund(o)) return "Refund due";
  if (o.paymentStatus === "paid") return "Paid";
  if (o.status === "Cancelled") return "Not paid";

  if (o.paymentMethod === "BANK_TRANSFER") {
    return o.paymentStatus === "failed" ? "Rejected" : "To verify";
  }
  return o.paymentStatus === "failed" ? "Failed" : "Pending";
};

// css class suffix for the payment text color
const payClass = (o) =>
  o.refundStatus === "refunded" ? "refunded" : needsRefund(o) ? "due" : o.paymentStatus;

const fmt = (n) =>
  Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const shortDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
});

const patchOrder = (o, data) =>
  o && String(o._id) === String(data.orderId)
    ? {
        ...o,
        status: data.status ?? o.status,
        paymentStatus: data.paymentStatus ?? o.paymentStatus,
        inventoryStatus: data.inventoryStatus ?? o.inventoryStatus,
        refundStatus: data.refundStatus ?? o.refundStatus,
        refundNote: data.refundNote ?? o.refundNote,
        refundReference: data.refundReference ?? o.refundReference,
      }
    : o;

const StatusSelect = ({ o, onChange }) => {
  // nothing ships before a prepaid order is confirmed
  const blockShip =
    ["BANK_TRANSFER", "ONLINE"].includes(o.paymentMethod) &&
    o.paymentStatus !== "paid";

  return (
    <select
      className={`order-status os-${statusClass(o.status)}`}
      value={o.status}
      disabled={NEXT[o.status].length === 0}
      onChange={(e) => onChange(o._id, e.target.value)}
      aria-label="Order status"
    >
      <option value={o.status}>{statusLabel(o.status)}</option>
      {NEXT[o.status].map((s) => (
        <option key={s} value={s} disabled={s === "Shipped" && blockShip}>
          {statusLabel(s)}
          {s === "Shipped" && blockShip ? " (confirm payment first)" : ""}
        </option>
      ))}
    </select>
  );
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  // payment verification
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [payBusyId, setPayBusyId] = useState(null);

  // refunds
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundNote, setRefundNote] = useState("");
  const [refundReference, setRefundReference] = useState("");
  const [itemsBack, setItemsBack] = useState(false);

  // small dialog opened from the buttons in the table
  const [quick, setQuick] = useState(null); // { type: "paid" | "reject" | "refund", id }

  const quickOrder = quick ? orders.find((o) => o._id === quick.id) || null : null;

  const closeModal = () => {
    setSelected(null);
    setRejecting(false);
    setNote("");
    setRefundNote("");
    setRefundReference("");
  };

  const openQuick = (type, order) => {
    setNote("");
    setRefundNote("");
    setRefundReference("");
    setItemsBack(false);
    setQuick({ type, id: order._id });
  };

  const closeQuick = () => setQuick(null);

  useEffect(() => {
    if (!quick) return;
    const onKey = (e) => e.key === "Escape" && setQuick(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quick]);

  // ---------- load ----------
  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/orders/admin/all`, { headers: authHeaders() });
      const d = await res.json();
      if (d.success) {
        setOrders(d.orders);
        setError("");
        setSelected((s) => (s ? d.orders.find((o) => o._id === s._id) || s : s));
      } else {
        setError(d.message || "Could not load orders");
      }
    } catch {
      setError("Server connection failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener("admin:refresh", load);
    return () => window.removeEventListener("admin:refresh", load);
  }, [load]);

  useLiveOrders("admin:order-updated", (data) => {
    setOrders((list) => list.map((o) => patchOrder(o, data)));
    setSelected((s) => patchOrder(s, data));
  });

  // ---------- actions ----------
  const updateStatus = async (id, status) => {
    try {
      const res = await fetch(`${API_URL}/orders/admin/${id}/status`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.message);
      setOrders((list) => list.map((o) => (o._id === id ? d.order : o)));
      setSelected((s) => (s && s._id === id ? d.order : s));
      toast.success(d.message);
    } catch (err) {
      toast.error(err.message || "Update failed");
    }
  };

  // payment received (paid), rejected (failed) or back to pending
  const updatePayment = async (id, paymentStatus, reason = "") => {
    setPayBusyId(id);
    try {
      const res = await fetch(`${API_URL}/orders/admin/${id}/payment`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ paymentStatus, note: reason }),
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.message);
      setOrders((list) => list.map((o) => (o._id === id ? d.order : o)));
      setSelected((s) => (s && s._id === id ? d.order : s));
      setRejecting(false);
      setNote("");
      setQuick(null);
      toast.success(d.message);
    } catch (err) {
      toast.error(err.message || "Update failed");
    } finally {
      setPayBusyId(null);
    }
  };

  // record (bank transfer) or start (online) the refund
  const processRefund = async (order) => {
    if (!order) return;

    if (!["BANK_TRANSFER", "ONLINE"].includes(order.paymentMethod)) {
      toast.error("Refund is not available for this payment method");
      return;
    }
    if (order.paymentStatus !== "paid") {
      toast.error("Only paid orders can be refunded");
      return;
    }
    if (!["Cancelled", "Delivered"].includes(order.status)) {
      toast.error("This order cannot be refunded yet");
      return;
    }

    const isOnline = order.paymentMethod === "ONLINE";
    const isDelivered = order.status === "Delivered";

    // bank transfer needs the refund UTR typed in
    const reference = refundReference.trim().replace(/\s+/g, "").toUpperCase();

    if (!isOnline && !/^[A-Z0-9]{6,30}$/.test(reference)) {
      toast.error("Enter a valid refund UTR (6 to 30 letters or numbers)");
      return;
    }
    if (isDelivered && !itemsBack) {
      toast.error("Confirm that you received the returned items");
      return;
    }

    setRefundBusy(true);

    try {
      const res = await fetch(`${API_URL}/orders/admin/${order._id}/refund`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({
          ...(isOnline ? {} : { refundReference: reference }),
          note: refundNote.trim(),
          ...(isDelivered ? { itemsReturned: true } : {}),
        }),
      });

      const d = await res.json();
      if (!d.success) throw new Error(d.message || "Refund update failed");

      setOrders((list) => list.map((o) => (o._id === order._id ? d.order : o)));
      setSelected((s) => (s && s._id === order._id ? d.order : s));

      setRefundNote("");
      setRefundReference("");
      setItemsBack(false);
      setQuick(null);

      toast.success(
        d.message || (isOnline ? "Razorpay refund initiated" : "Refund recorded successfully")
      );

      await load();
    } catch (err) {
      toast.error(err.message || "Refund update failed");
    } finally {
      setRefundBusy(false);
    }
  };

  const copyText = async (text, name) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${name} copied`);
    } catch {
      toast.error("Could not copy");
    }
  };

  // ---------- filters ----------
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return orders.filter((o) => {
      if (filter === "Verify") {
        if (!isBankPending(o)) return false;
      } else if (filter === "Refund") {
        if (!needsRefund(o)) return false;
      } else if (filter === "Refunded") {
        if (o.refundStatus !== "refunded") return false;
      } else if (filter !== "All" && o.status !== filter) {
        return false;
      }

      if (!q) return true;

      return (
        o._id.slice(-6).toLowerCase().includes(q) ||
        o.user?.name?.toLowerCase().includes(q) ||
        o.user?.email?.toLowerCase().includes(q) ||
        o.address?.fullName?.toLowerCase().includes(q) ||
        o.address?.phone?.includes(q) ||
        (o.paymentReference || "").toLowerCase().includes(q) ||
        (o.refundReference || "").toLowerCase().includes(q)
      );
    });
  }, [orders, filter, search]);

  const counts = useMemo(() => {
    const c = {
      All: orders.length,
      Verify: orders.filter(isBankPending).length,
      Refund: orders.filter(needsRefund).length,
      Refunded: orders.filter((o) => o.refundStatus === "refunded").length,
    };
    STATUSES.forEach((s) => {
      c[s] = orders.filter((o) => o.status === s).length;
    });
    return c;
  }, [orders]);

  // ---------- pagination ----------
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const goTo = (n) => setPage(Math.min(Math.max(1, n), pages));

  const a = selected?.address?.fullName ? selected.address : null;

  const quickName = quickOrder
    ? quickOrder.user?.name || quickOrder.address?.fullName || "the customer"
    : "";

  return (
    <>
      {/* toolbar */}
      <div className="pl-toolbar">
        <div className="pl-search">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3"
              fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
            />
          </svg>
          <input
            type="search"
            placeholder="Search order #, name, email, phone, reference"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <p className="tb-summary">
          {orders.length} {orders.length === 1 ? "order" : "orders"} · {counts.Placed} new
          {counts.Verify > 0 && ` · ${counts.Verify} to verify`}
          {counts.Refund > 0 && ` · ${counts.Refund} to refund`}
        </p>
      </div>

      <div className="pl-card">
        {/* tabs */}
        <div className="od-tabs">
          {["All", "Verify", "Refund", ...STATUSES, "Refunded"].map((s) => (
            <button
              key={s}
              type="button"
              className={`${filter === s ? "active" : ""} ${
                (s === "Verify" || s === "Refund") && counts[s] > 0 ? "attn" : ""
              }`}
              onClick={() => { setFilter(s); setPage(1); }}
            >
              {tabLabel(s)} <span>{counts[s]}</span>
            </button>
          ))}
        </div>

        <div className="admin-table-wrap pl-wrap">
          <table className="admin-table pl-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th className="pl-th-end">View</th>
              </tr>
            </thead>

            <tbody>
              {visible.map((o) => {
                const name = o.user?.name || o.address?.fullName || "—";
                const qty = o.items.reduce((s, i) => s + i.quantity, 0);

                return (
                  <tr key={o._id}>
                    <td className="od-id">#{o._id.slice(-6).toUpperCase()}</td>

                    <td>
                      <div className="od-customer">
                        <span className="av">{name.trim().charAt(0).toUpperCase()}</span>
                        <div>
                          <strong>{name}</strong><br></br>
                          {o.user?.email && <small>{o.user.email}</small>}
                        </div>
                      </div>
                    </td>

                    <td className="od-muted">{shortDate(o.createdAt)}</td>
                    <td className="od-muted">{qty} {qty === 1 ? "item" : "items"}</td>

                    <td>
                      <div className="od-total">
                        <strong>₹{fmt(o.totalAmount)}</strong>
                        {o.discount > 0 && <small>saved ₹{fmt(o.discount)}</small>}
                      </div>
                    </td>

                    <td>
                      <div className="od-pay">
                        <span>{PAY_METHOD[o.paymentMethod] || o.paymentMethod}</span>
                        <em className={`od-pay-${payClass(o)}`}>{payText(o)}</em>
                      </div>
                    </td>

                    {/* status column */}
                    <td>
                      {isBankPending(o) ? (
                        <div className="od-status-actions">
                          <button
                            type="button"
                            className="od-btn od-btn-ok od-btn-sm"
                            disabled={payBusyId === o._id}
                            onClick={() => openQuick("paid", o)}
                          >
                            Payment received
                          </button>
                          <button
                            type="button"
                            className="od-btn od-btn-no od-btn-sm"
                            disabled={payBusyId === o._id}
                            onClick={() => openQuick("reject", o)}
                          >
                            Reject
                          </button>
                        </div>
                      ) : needsRefund(o) ? (
                        <div className="od-status-cell">
                          <StatusSelect o={o} onChange={updateStatus} />
                          <button
                            type="button"
                            className="od-btn od-btn-refund od-btn-sm"
                            onClick={() => openQuick("refund", o)}
                          >
                            {o.paymentMethod === "ONLINE" ? "Razorpay refund" : "Refund"} ₹{fmt(o.totalAmount)}
                          </button>
                        </div>
                      ) : (
                        <StatusSelect o={o} onChange={updateStatus} />
                      )}
                    </td>

                    <td>
                      <div className="pl-actions">
                        <button
                          type="button"
                          className="pl-icon-btn"
                          title="View order"
                          aria-label={`View order ${o._id.slice(-6)}`}
                          onClick={() => {
                            setSelected(o);
                            setRefundReference("");
                            setRefundNote("");
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                            <path
                              d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"
                              fill="none" stroke="currentColor" strokeWidth="1.8"
                              strokeLinecap="round" strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {loading && <p className="admin-empty">Loading orders...</p>}
          {!loading && error && orders.length === 0 && <p className="admin-empty">{error}</p>}
          {!loading && !error && filtered.length === 0 && (
            <p className="admin-empty">No orders found.</p>
          )}
        </div>

        {/* pagination */}
        {filtered.length > 0 && (
          <div className="pl-foot">
            <span>
              Showing {start + 1}-{Math.min(start + PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length} orders
            </span>

            {pages > 1 && (
              <nav className="pl-pages" aria-label="Pagination">
                <button type="button" disabled={current <= 1} onClick={() => goTo(current - 1)}>
                  ←
                </button>

                {pageList(current, pages).map((n, i) =>
                  n === "…" ? (
                    <span key={`gap${i}`}>…</span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      className={n === current ? "active" : ""}
                      onClick={() => goTo(n)}
                    >
                      {n}
                    </button>
                  )
                )}

                <button type="button" disabled={current >= pages} onClick={() => goTo(current + 1)}>
                  →
                </button>
              </nav>
            )}
          </div>
        )}
      </div>

      {/* ---------- order details ---------- */}
      {selected && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box od-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" aria-label="Close" onClick={closeModal}>
              ×
            </button>

            <div className="od-modal-head">
              <div>
                <h2>Order #{selected._id.slice(-6).toUpperCase()}</h2>
                <span>
                  {new Date(selected.createdAt).toLocaleString("en-IN", {
                    day: "numeric", month: "short", year: "numeric",
                    hour: "numeric", minute: "2-digit",
                  })}
                </span>
              </div>

              <span className={`od-pill os-${statusClass(selected.status)}`}>
                {statusLabel(selected.status)}
              </span>
            </div>

            {/* items */}
            <h4>Items</h4>
            {selected.items.map((i) => (
              <div key={i._id} className="order-item">
                <img src={toSrc(i.image)} alt={i.name} />
                <div>
                  <p>{i.name}</p>
                  <small>Size {i.size || "M"} · Qty {i.quantity} × ₹{fmt(i.price)}</small>
                </div>
                <p>₹{fmt(i.price * i.quantity)}</p>
              </div>
            ))}

            {/* summary */}
            <div className="od-summary">
              <div>
                <span>Subtotal</span>
                <span>₹{fmt(selected.itemsTotal ?? selected.totalAmount)}</span>
              </div>

              {selected.discount > 0 && (
                <div className="od-save">
                  <span>Discount ({selected.couponCode})</span>
                  <span>− ₹{fmt(selected.discount)}</span>
                </div>
              )}

              {selected.shippingFee > 0 && (
                <div>
                  <span>Shipping</span>
                  <span>₹{fmt(selected.shippingFee)}</span>
                </div>
              )}

              <div className="od-grand">
                <span>Total</span>
                <span>₹{fmt(selected.totalAmount)}</span>
              </div>
            </div>

            {/* address and payment */}
            <div className="od-two">
              <div>
                <h4>Delivery address</h4>
                {a ? (
                  <>
                    <p><strong>{a.fullName}</strong></p>
                    <p>{a.line1}{a.line2 ? `, ${a.line2}` : ""}</p>
                    <p>{a.city}, {a.state} - {a.pincode}</p>
                    <p>Phone: {a.phone}</p>
                  </>
                ) : (
                  <p>Address not available.</p>
                )}
              </div>

              <div>
                <h4>Payment</h4>
                <p><strong>{PAY_METHOD[selected.paymentMethod] || selected.paymentMethod}</strong></p>
                <p>
                  <em className={`od-pay-st od-pay-${payClass(selected)}`}>
                    {payText(selected)}
                  </em>
                </p>
                {selected.paymentStatus === "paid" && selected.paymentVerifiedAt && (
                  <p className="od-small">Confirmed {shortDate(selected.paymentVerifiedAt)}</p>
                )}
                {selected.paymentMethod === "ONLINE" && selected.razorpayPaymentId && (
                  <p className="od-small">Razorpay ID: {selected.razorpayPaymentId}</p>
                )}
                {selected.refundStatus === "refunded" && selected.refundReference && (
                  <p className="od-small">Refund ref: {selected.refundReference}</p>
                )}
              </div>
            </div>

            {/* bank transfer */}
            {selected.paymentMethod === "BANK_TRANSFER" && (
              <div className="od-verify">
                <h4>Bank transfer</h4>

                <div className="od-ref">
                  <span>Payment reference (UTR)</span>
                  <code>{selected.paymentReference || "Not given"}</code>
                  {selected.paymentReference && (
                    <button
                      type="button"
                      className="od-copy"
                      onClick={() => copyText(selected.paymentReference, "Payment reference")}
                    >
                      Copy
                    </button>
                  )}
                </div>

                {selected.status !== "Cancelled" && selected.paymentStatus !== "paid" && (
                  <p className="od-verify-hint">
                    Look for this reference and the amount <strong>₹{fmt(selected.totalAmount)}</strong>{" "}
                    in your bank statement, then mark the payment as received. The order can't be
                    shipped before that.
                  </p>
                )}

                {selected.paymentStatus === "failed" && selected.paymentNote && (
                  <p className="od-verify-note">Rejected: {selected.paymentNote}</p>
                )}

                {selected.status === "Cancelled" &&
                  selected.paymentStatus === "paid" &&
                  selected.refundStatus !== "refunded" && (
                    <p className="od-verify-note">
                      This order is cancelled but the payment was received.{" "}
                      {selected.refundStatus === "pending"
                        ? `Refund ₹${fmt(selected.totalAmount)} to the customer.`
                        : "The customer can now request a refund."}
                    </p>
                  )}

                {selected.status !== "Cancelled" &&
                  (rejecting ? (
                    <div className="od-reject">
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Reason shown to the customer (optional)"
                        maxLength={200}
                        autoFocus
                      />

                      <div className="od-verify-actions">
                        <button
                          type="button"
                          className="od-btn od-btn-no"
                          disabled={payBusyId === selected._id}
                          onClick={() => updatePayment(selected._id, "failed", note.trim())}
                        >
                          {payBusyId === selected._id ? "Saving..." : "Reject payment"}
                        </button>

                        <button
                          type="button"
                          className="od-btn od-btn-ghost"
                          onClick={() => { setRejecting(false); setNote(""); }}
                        >
                          Back
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="od-verify-actions">
                      {selected.paymentStatus !== "paid" && (
                        <button
                          type="button"
                          className="od-btn od-btn-ok"
                          disabled={payBusyId === selected._id}
                          onClick={() => updatePayment(selected._id, "paid")}
                        >
                          {payBusyId === selected._id ? "Saving..." : "Payment received"}
                        </button>
                      )}

                      {selected.paymentStatus === "pending" && (
                        <button
                          type="button"
                          className="od-btn od-btn-no"
                          onClick={() => setRejecting(true)}
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            )}

            {/* status */}
            <h4>Update status</h4>
            <div className="od-status-row">
              <StatusSelect o={selected} onChange={updateStatus} />
              {NEXT[selected.status].length === 0 && (
                <small>This order can't be changed any more.</small>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- small dialog from the table buttons ---------- */}
      {quick && quickOrder && (
        <div className="modal-overlay od-quick-overlay" onClick={closeQuick}>
          <div
            className="modal-box od-quick"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="modal-close" aria-label="Close" onClick={closeQuick}>
              ×
            </button>

            {/* payment received */}
            {quick.type === "paid" && (
              <>
                <h2>Payment received?</h2>
                <p className="od-quick-lead">
                  Check your bank statement. Confirm only if{" "}
                  <strong>₹{fmt(quickOrder.totalAmount)}</strong> from {quickName} has reached
                  your account.
                </p>

                <div className="od-ref">
                  <span>Reference (UTR)</span>
                  <code>{quickOrder.paymentReference || "Not given"}</code>
                  {quickOrder.paymentReference && (
                    <button
                      type="button"
                      className="od-copy"
                      onClick={() => copyText(quickOrder.paymentReference, "Reference")}
                    >
                      Copy
                    </button>
                  )}
                </div>

                <div className="od-verify-actions">
                  <button
                    type="button"
                    className="od-btn od-btn-ok"
                    disabled={payBusyId === quickOrder._id}
                    onClick={() => updatePayment(quickOrder._id, "paid")}
                  >
                    {payBusyId === quickOrder._id ? "Saving..." : "Yes, payment received"}
                  </button>
                  <button type="button" className="od-btn od-btn-ghost" onClick={closeQuick}>
                    Cancel
                  </button>
                </div>
              </>
            )}

            {/* reject */}
            {quick.type === "reject" && (
              <>
                <h2>Reject payment</h2>
                <p className="od-quick-lead">
                  {quickName} will see this reason and can send a corrected reference. Order #
                  {quickOrder._id.slice(-6).toUpperCase()}, ₹{fmt(quickOrder.totalAmount)}.
                </p>

                <label className="od-field">Reason (optional)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. We could not find this transfer"
                  maxLength={200}
                  autoFocus
                />

                <div className="od-verify-actions">
                  <button
                    type="button"
                    className="od-btn od-btn-no"
                    disabled={payBusyId === quickOrder._id}
                    onClick={() => updatePayment(quickOrder._id, "failed", note.trim())}
                  >
                    {payBusyId === quickOrder._id ? "Saving..." : "Reject payment"}
                  </button>
                  <button type="button" className="od-btn od-btn-ghost" onClick={closeQuick}>
                    Cancel
                  </button>
                </div>
              </>
            )}

            {/* refund */}
            {quick.type === "refund" && (
              <>
                <h2>Refund ₹{fmt(quickOrder.totalAmount)}</h2>

                <p className="od-quick-lead">
                  {quickOrder.paymentMethod === "ONLINE"
                    ? "A refund will be initiated through Razorpay."
                    : `Send the money back to ${quickName}'s bank account first, then enter the refund UTR.`}{" "}
                  Order #{quickOrder._id.slice(-6).toUpperCase()}.
                </p>

                {quickOrder.paymentMethod === "BANK_TRANSFER" && (
                  <>
                    <label className="od-field">Refund UTR / transaction reference</label>

                    <input
                      type="text"
                      value={refundReference}
                      onChange={(e) =>
                        setRefundReference(e.target.value.toUpperCase().replace(/\s+/g, ""))
                      }
                      placeholder="Enter refund UTR number"
                      maxLength={30}
                      disabled={refundBusy}
                      autoFocus
                    />
                  </>
                )}

                <label className="od-field">Note (optional)</label>

                <input
                  type="text"
                  value={refundNote}
                  onChange={(e) => setRefundNote(e.target.value)}
                  placeholder="Enter refund note"
                  maxLength={200}
                  disabled={refundBusy}
                />

                {quickOrder.status === "Delivered" && (
                  <label className="od-check">
                    <input
                      type="checkbox"
                      checked={itemsBack}
                      onChange={(e) => setItemsBack(e.target.checked)}
                    />
                    <span>I have received the returned items</span>
                  </label>
                )}

                <div className="od-verify-actions">
                  <button
                    type="button"
                    className="od-btn od-btn-ok"
                    disabled={
                      refundBusy ||
                      (quickOrder.paymentMethod === "BANK_TRANSFER" && !refundReference.trim())
                    }
                    onClick={() => processRefund(quickOrder)}
                  >
                    {refundBusy
                      ? "Processing..."
                      : quickOrder.paymentMethod === "ONLINE"
                      ? "Initiate Razorpay refund"
                      : "Confirm refund completed"}
                  </button>

                  <button type="button" className="od-btn od-btn-ghost" onClick={closeQuick}>
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}