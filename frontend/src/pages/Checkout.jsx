import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import "./Checkout.css";
import { ShopContext } from "../context/ShopContext";
import API_URL from "../utils/api";
import { getThumb } from "../utils/imageUtils";
import { parseCartKey } from "../utils/cartKey";
import useAddresses from "../utils/useAddresses";
import AddressModal from "./AddressModal";
import { getPrice } from "../utils/pricing";
import { payOrder } from "../utils/razorpay";

const REF_RE = /^[A-Z0-9]{6,30}$/;                                   // NEW
const cleanRef = (v) => String(v || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 30);   // NEW
const groupDigits = (s) => String(s || "").replace(/(\d{4})(?=\d)/g, "$1 ");                         // NEW

export default function Checkout() {
  const {
    all_product, cartItem, getTotalCartAmount, clearCart,
    coupon, removeCoupon, discount, payableAmount,
  } = useContext(ShopContext);
  const navigate = useNavigate();

  const { addresses, loading: addrLoading, reload } = useAddresses();
  const [selectedId, setSelectedId] = useState(null);
  const [modal, setModal] = useState({ open: false, address: null });

  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(false); // stops the "cart is empty" flash after ordering

  // NEW: payment choice
  const [bank, setBank] = useState(null);             // { enabled, accountName, bankName, ... }
  const [method, setMethod] = useState("COD");        // "COD" or "BANK_TRANSFER"
  const [reference, setReference] = useState("");
  const [refTouched, setRefTouched] = useState(false);

  const items = Object.keys(cartItem)
    .filter((k) => cartItem[k] > 0)
    .map((k) => {
      const { productId, size } = parseCartKey(k);
      const product = all_product.find((p) => p._id === productId);
      return product ? { key: k, product, size, qty: cartItem[k] } : null;
    })
    .filter(Boolean);

  const total = getTotalCartAmount();   // subtotal before the discount

  // customers only
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      toast.error("Please log in to checkout");
      navigate("/login");
    }
  }, [navigate]);

  // NEW: ask the server whether bank transfer is on, and for the bank details
  const loadBank = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/payment`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const d = await res.json();
      if (d.success) {
        setBank(d.bankTransfer);
        // if it was switched off while the customer was here, go back to cash on delivery
        if (!d.bankTransfer.enabled) setMethod("COD");
      }
    } catch {
      setBank(null); // cash on delivery still works
    }
  };

  useEffect(() => {
    if (localStorage.getItem("token")) loadBank();
  }, []);

  // select the default address (or the first one) when addresses load
  useEffect(() => {
    if (addresses.length === 0) {
      setSelectedId(null);
      return;
    }
    setSelectedId((prev) =>
      addresses.some((a) => a._id === prev)
        ? prev
        : (addresses.find((a) => a.isDefault) || addresses[0])._id
    );
  }, [addresses]);

  const closeModal = () => setModal({ open: false, address: null });

  const handleSaved = async (saved) => {
    await reload();
    setSelectedId(saved._id); // use the address that was just added or edited
    closeModal();
  };

  // NEW: copy a bank detail
  const copy = async (text, name) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${name} copied`);
    } catch {
      toast.error("Could not copy");
    }
  };

  const bankOn = Boolean(bank?.enabled);
  const refOk = REF_RE.test(reference);
  const showRefError = method === "BANK_TRANSFER" && refTouched && !refOk;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedId) return toast.error("Please select a delivery address");
    if (items.length === 0) return toast.error("Your cart is empty");

    // NEW: a bank transfer needs the transaction reference
    if (method === "BANK_TRANSFER" && !refOk) {
      setRefTouched(true);
      return toast.error("Enter the transaction reference (UTR) of your payment");
    }

    setPlacing(true);
    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          items: items.map((l) => ({
            productId: l.product._id,
            size: l.size,
            quantity: l.qty,
          })),
          addressId: selectedId,
          couponCode: coupon?.code || "",
          paymentMethod: method,                                            // NEW
          paymentReference: method === "BANK_TRANSFER" ? reference : "",    // NEW
        }),
      });
      const data = await response.json();

      if (response.status === 401) {
        toast.error(data.message || "Please log in again");
        navigate("/login");
        return;
      }
      if (!data.success) {
        toast.error(data.message || "Could not place the order");
        // if the promo code was the problem, drop it so the customer can retry
        if (coupon && /promo code/i.test(data.message || "")) removeCoupon();
        // NEW: if bank transfer was switched off, go back to cash on delivery
        if (/bank transfer is not available/i.test(data.message || "")) {
          setMethod("COD");
          loadBank();
        }
        return;
      }

            setPlaced(true);
      if (typeof clearCart === "function") clearCart();

      if (method === "ONLINE") {
        const paid = await payOrder(data.order._id);
        if (paid) toast.success("Payment successful");
        else toast.error("Payment not completed. You can pay from your order page.");
        navigate(`/order-success/${data.order._id}`, { replace: true });
        return;
      }

      toast.success(
        method === "BANK_TRANSFER"
          ? "Order placed. We will confirm your payment soon."
          : "Order placed successfully"
      );
      navigate(`/order-success/${data.order._id}`, { replace: true });
    } catch {
      toast.error("Server connection failed");
    } finally {
      setPlacing(false);
    }
  };

  if (placed) return null;

  if (items.length === 0) {
    return (
      <div className="checkout container checkout-empty">
        <h1>Your cart is empty</h1>
        <Link to="/" className="btn btn-primary">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="checkout container">
      <h1>Checkout</h1>

      <div className="checkout-grid">
        <form className="checkout-form" onSubmit={handleSubmit} noValidate>
          <div className="addr-head">
            <h2>Delivery address</h2>
            <Link to="/my-addresses">Manage addresses</Link>
          </div>

          {addrLoading && <p>Loading your addresses...</p>}

          {!addrLoading && addresses.length === 0 && (
            <p className="addr-empty">You have no saved address yet. Add one to continue.</p>
          )}

          <div className="addr-list">
            {addresses.map((a) => (
              <label
                key={a._id}
                className={`addr-card ${selectedId === a._id ? "selected" : ""}`}
              >
                <input
                  type="radio"
                  name="address"
                  checked={selectedId === a._id}
                  onChange={() => setSelectedId(a._id)}
                />
                <div className="addr-body">
                  <div>
                    <strong>{a.fullName}</strong>{" "}
                    <span className="addr-tag">{a.label}</span>
                    {a.isDefault && <span className="addr-tag addr-tag-default">Default</span>}
                  </div>
                  <p>
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}
                  </p>
                  <p>{a.city}, {a.state} - {a.pincode}</p>
                  <p>Phone: {a.phone}</p>
                  <button
                    type="button"
                    className="addr-link"
                    onClick={(e) => {
                      e.preventDefault();
                      setModal({ open: true, address: a });
                    }}
                  >
                    Edit
                  </button>
                </div>
              </label>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-dark"
            onClick={() => setModal({ open: true, address: null })}
          >
            + Add new address
          </button>

          {/* CHANGED: payment choice */}
          <h2>Payment</h2>

          <div className="pay-options" role="radiogroup" aria-label="Payment method">
            <label className={`pay-option ${method === "COD" ? "selected" : ""}`}>
              <input
                type="radio"
                name="payment"
                checked={method === "COD"}
                onChange={() => setMethod("COD")}
              />
              <div>
                <strong>Cash on Delivery</strong>
                <small>Pay in cash when your order arrives</small>
              </div>
            </label>

                        <label className={`pay-option ${method === "ONLINE" ? "selected" : ""}`}>
              <input
                type="radio"
                name="payment"
                checked={method === "ONLINE"}
                onChange={() => setMethod("ONLINE")}
              />
              <div>
                <strong>Pay online</strong>
                <small>UPI, cards, netbanking, wallets</small>
              </div>
            </label>

            {bankOn && (
              <label className={`pay-option ${method === "BANK_TRANSFER" ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="payment"
                  checked={method === "BANK_TRANSFER"}
                  onChange={() => setMethod("BANK_TRANSFER")}
                />
                <div>
                  <strong>Bank transfer</strong>
                  <small>Pay now from your banking app or UPI</small>
                </div>
              </label>
            )}
          </div>

          {/* NEW: bank details and reference */}
          {method === "BANK_TRANSFER" && bankOn && (
            <div className="bank-box">
              <p className="bank-amount">
                Transfer exactly <strong>₹{payableAmount.toFixed(2)}</strong> to this account
              </p>

              <dl className="bank-list">
                {[
                  ["Account holder", bank.accountName, bank.accountName],
                  ["Bank", bank.bankName, null],
                  ["Account number", groupDigits(bank.accountNumber), bank.accountNumber],
                  ["IFSC", bank.ifsc, bank.ifsc],
                  ["Branch", bank.branch, null],
                  ["UPI ID", bank.upiId, bank.upiId],
                ]
                  .filter(([, value]) => value)
                  .map(([name, value, copyValue]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>
                        <span>{value}</span>
                        {copyValue && (
                          <button
                            type="button"
                            className="bank-copy"
                            onClick={() => copy(copyValue, name)}
                            aria-label={`Copy ${name}`}
                          >
                            Copy
                          </button>
                        )}
                      </dd>
                    </div>
                  ))}
              </dl>

              {bank.instructions && <p className="bank-note">{bank.instructions}</p>}

              <label className="bank-ref" htmlFor="payment-ref">
                <span>Transaction reference (UTR)</span>
                <input
                  id="payment-ref"
                  value={reference}
                  onChange={(e) => setReference(cleanRef(e.target.value))}
                  onBlur={() => setRefTouched(true)}
                  placeholder="e.g. 412345678901"
                  autoComplete="off"
                  className={showRefError ? "bad" : ""}
                />
                {showRefError ? (
                  <em>Enter 6 to 30 letters or numbers, as shown in your bank app</em>
                ) : (
                  <small>
                    You get it after paying. Find it under the transaction details in your bank
                    or UPI app.
                  </small>
                )}
              </label>

              <p className="bank-after">
                Your order is placed now, and we ship it once we confirm your payment.
              </p>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={placing || !selectedId}>
            {placing ? "Placing order..." : `Place order · ₹${payableAmount.toFixed(2)}`}
          </button>
        </form>

        <aside className="checkout-summary">
          <h2>Order summary</h2>

          {items.map(({ key, product: p, size, qty }) => {
  const unit = getPrice(p, size);
  return (
    <div key={key} className="checkout-item">
      <img src={getThumb(p)} alt={p.name} />
      <div>
        <p className="checkout-item-name">{p.name}</p>
        <small>Size {size} · Qty {qty} × ₹{unit.toFixed(2)}</small>
      </div>
      <p>₹{(unit * qty).toFixed(2)}</p>
    </div>
  );
})}
          <div className="checkout-line"><span>Subtotal</span><span>₹{total.toFixed(2)}</span></div>

          {coupon && discount > 0 && (
            <div className="checkout-line checkout-discount">
              <span>Discount ({coupon.code})</span>
              <span>− ₹{discount.toFixed(2)}</span>
            </div>
          )}

          <div className="checkout-line"><span>Shipping</span><span>Free</span></div>
          <div className="checkout-line checkout-total">
            <span>Total</span>
            <span>₹{payableAmount.toFixed(2)}</span>
          </div>

          {!coupon && (
            <p className="checkout-promo-hint">
              Have a promo code? <Link to="/cart">Apply it in your cart</Link>
            </p>
          )}
        </aside>
      </div>

      <AddressModal
        open={modal.open}
        address={modal.address}
        onClose={closeModal}
        onSaved={handleSaved}
      />
    </div>
  );
}