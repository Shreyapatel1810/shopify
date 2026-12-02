import React, { useContext, useState } from 'react'
import "./CartItems.css"
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ShopContext } from '../../context/ShopContext'
import { getThumb } from "../../utils/imageUtils";
import { parseCartKey } from "../../utils/cartKey";
import { getPrice, getAvailable } from "../../utils/pricing";

const TrashIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
            d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"
            fill="none" stroke="currentColor" strokeWidth="1.8"
            strokeLinecap="round" strokeLinejoin="round"
        />
    </svg>
);

const CartItems = () => {
    const {
        getTotalCartAmount, all_product, cartItem, addTocart, removeFromcart,
        coupon, couponLoading, applyCoupon, removeCoupon, discount, payableAmount,
    } = useContext(ShopContext);

    const MAX_QTY = 10;

    const [code, setCode] = useState("");

    const items = Object.keys(cartItem)
        .filter((k) => cartItem[k] > 0)
        .map((k) => {
            const { productId, size } = parseCartKey(k);
            const product = all_product.find((p) => p._id === productId);
            return product ? { key: k, product, size, qty: cartItem[k] } : null;
        })
        .filter(Boolean);

    const total = getTotalCartAmount();
    const navigate = useNavigate();

    const handleCheckout = () => {
        if (!localStorage.getItem("token")) {
            toast.error("Please log in to checkout")
            navigate("/login");
            return;
        }
        navigate("/checkout");
    }

    const handleApply = async (e) => {
        e.preventDefault();
        if (!code.trim()) {
            toast.error("Enter a promo code");
            return;
        }
        const ok = await applyCoupon(code);
        if (ok) setCode("");
    };

    if (items.length === 0) {
        return (
            <div className="cartitems container cartitems-empty">
                <div className="cartitems-empty-badge" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="34" height="34">
                        <path
                            d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.1L20 8H6.2"
                            fill="none" stroke="currentColor" strokeWidth="1.8"
                            strokeLinecap="round" strokeLinejoin="round"
                        />
                        <circle cx="9.5" cy="19.5" r="1.4" fill="currentColor" />
                        <circle cx="17" cy="19.5" r="1.4" fill="currentColor" />
                    </svg>
                </div>
                <h1>Your cart is empty</h1>
                <p>Looks like you haven't added anything yet.</p>
                <Link to="/" className="btn btn-primary">Continue shopping</Link>
            </div>
        )
    }

    return (
        <div className='cartitems container'>
            <div className="cartitems-head">
                <h1 className="cartitems-title">Shopping cart</h1>
                <span className="cartitems-bar" aria-hidden="true" />
                <p>{items.length} {items.length === 1 ? "item" : "items"} in your cart</p>
            </div>

            <div className="cartitems-list">
                <div className="cartitems-format-main cartitems-header">
                    <p>Product</p>
                    <p>Title</p>
                    <p>Price</p>
                    <p>Quantity</p>
                    <p>Total</p>
                    <p>Remove</p>
                </div>

                {items.map(({ key, product: e, size, qty }) => {
                    const unit = getPrice(e, size);
                    const available = getAvailable(e, size);
                    const maxQty = Math.min(MAX_QTY, available);
                    return (
                        <div key={key} className='cartitems-format cartitems-format-main'>
                            <img src={getThumb(e) || ""} alt={e.name} className="carticon-product-icon" />
                            <p className="cartitems-name">
                                {e.name}
                                <small className="cartitems-size">Size: {size}</small>
                                {qty > available && (
                                    <small className="cartitems-warn">
                                        Only {available} available in this size
                                    </small>
                                )}
                            </p>
                            <p className="cartitems-price">₹{unit.toFixed(2)}</p>
                            <div className='cartitems-quantity'>
                                <button onClick={() => removeFromcart(e._id, size)} aria-label={`Decrease ${e.name}`}>−</button>
                                <span>{qty}</span>
                                <button
                                    onClick={() => addTocart(e._id, size)}
                                    disabled={qty >= maxQty}
                                    aria-label={`Increase ${e.name}`}
                                >+</button>
                            </div>
                            <p className="cartitems-line-total">₹{(unit * qty).toFixed(2)}</p>
                            <button className="cartitems-remove" onClick={() => removeFromcart(e._id, size)} aria-label={`Remove one ${e.name}`}>
                                <TrashIcon />
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="cartitems-down">
                <div className="cartitems-total">
                    <h2>Cart totals</h2>
                    <div>
                        <div className="cartitems-total-item">
                            <p>Subtotal</p>
                            <p>₹{total.toFixed(2)}</p>
                        </div>

                        {coupon && discount > 0 && (
                            <div className="cartitems-total-item cartitems-total-discount">
                                <p>Discount ({coupon.code})</p>
                                <p>− ₹{discount.toFixed(2)}</p>
                            </div>
                        )}

                        <div className="cartitems-total-item">
                            <p>Shipping fee</p>
                            <p>Free</p>
                        </div>
                        <div className="cartitems-total-item cartitems-grand-total">
                            <p>Total</p>
                            <p>₹{payableAmount.toFixed(2)}</p>
                        </div>
                    </div>
                    <button className="btn btn-primary" onClick={handleCheckout}>Proceed to checkout</button>
                </div>

                <div className="cartitems-promocode">
                    <h2>Promo code</h2>
                    <p>If you have a promo code, enter it here.</p>

                    {coupon ? (
                        <div className="cartitems-coupon-applied">
                            <div>
                                <strong>{coupon.code}</strong>
                                <span>
                                    {coupon.description ||
                                        (coupon.type === "percent"
                                            ? `${coupon.value}% off`
                                            : coupon.type === "flat"
                                                ? `₹${coupon.value} off`
                                                : "Applied")}
                                </span>
                            </div>
                            <button type="button" onClick={removeCoupon}>Remove</button>
                        </div>
                    ) : (
                        <form className="cartitems-promobox" onSubmit={handleApply}>
                            <input
                                type="text"
                                placeholder="Promo code"
                                aria-label="Promo code"
                                value={code}
                                onChange={(e) => setCode(e.target.value.toUpperCase())}
                                maxLength={20}
                            />
                            <button type="submit" className="btn btn-dark" disabled={couponLoading}>
                                {couponLoading ? "Checking..." : "Apply"}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    )
}

export default CartItems