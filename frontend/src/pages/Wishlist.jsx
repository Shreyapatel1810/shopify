import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { ShopContext } from "../context/ShopContext";
import Item from "../components/Item/Item";
import "./wishlist.css";

const HeartBadge = () => (
  <div className="wishlist-badge" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="34" height="34">
      <path
        d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2 0 3.5 1.1 4.3 2.4h2.6c.8-1.3 2.3-2.4 4.3-2.4 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z"
        fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
      />
    </svg>
  </div>
);

export default function Wishlist() {
  const { all_product = [], wishlistIds = [], currentUser, loading } = useContext(ShopContext);

  // keep the order the user saved them in
  const products = wishlistIds
    .map((id) => all_product.find((p) => String(p._id) === id))
    .filter(Boolean);

  if (!currentUser) {
    return (
      <div className="wishlist container wishlist-empty">
        <HeartBadge />
        <h1>Your wishlist</h1>
        <p>Please log in to see your saved products.</p>
        <Link to="/login" className="btn btn-primary">Log in</Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="wishlist container wishlist-empty">
        <p>Loading your wishlist...</p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="wishlist container wishlist-empty">
        <HeartBadge />
        <h1>Your wishlist is empty</h1>
        <p>Tap the heart on any product to save it here.</p>
        <Link to="/shop" className="btn btn-primary">Browse products</Link>
      </div>
    );
  }

  return (
    <div className="wishlist container">
      <div className="wishlist-head">
        <h1>Your wishlist</h1>
        <span className="wishlist-bar" aria-hidden="true" />
        <p>
          <strong>{products.length}</strong>{" "}
          {products.length === 1 ? "saved product" : "saved products"}
        </p>
      </div>

      <div className="product-grid">
        {products.map((item) => (
          <div className="wishlist-card" key={item._id}>
            <Item
              _id={item._id}
              name={item.name}
              image={item.image}
              price={item.price}
              stock={item.stock}
            />
          </div>
        ))}
      </div>
    </div>
  );
}