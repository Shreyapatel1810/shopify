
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
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);

export default function Wishlist() {
  const {
    all_product = [],
    wishlistIds = [],
    currentUser,
    loading,
  } = useContext(ShopContext);

  // Preserve the order in which products were saved.
  const products = wishlistIds
    .map((id) =>
      all_product.find(
        (product) => String(product._id) === String(id)
      )
    )
    .filter(Boolean);

  if (!currentUser) {
    return (
      <main className="wishlist wishlist-state container">
        <HeartBadge />

        <span className="wishlist-eyebrow">
          YOUR PERSONAL COLLECTION
        </span>

        <h1>Your wishlist</h1>

        <p>
          Please log in to see the products you've saved.
        </p>

        <Link to="/login" className="wishlist-action">
          Log in <span>→</span>
        </Link>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="wishlist wishlist-state container">
        <div className="wishlist-loader" />

        <h1>Loading your wishlist</h1>

        <p>
          Just a moment while we find your saved products.
        </p>
      </main>
    );
  }

  if (products.length === 0) {
    return (
      <main className="wishlist wishlist-state container">
        <HeartBadge />

        <span className="wishlist-eyebrow">
          YOUR PERSONAL COLLECTION
        </span>

        <h1>Your wishlist is empty</h1>

        <p>
          Keep track of the pieces you love. Tap the heart on
          any product to save it here.
        </p>

        <Link to="/shop" className="wishlist-action">
          Explore collection <span>→</span>
        </Link>
      </main>
    );
  }

  return (
    <main className="wishlist container">
      <header className="wishlist-head">
        <div className="wishlist-heading">
          <span className="wishlist-eyebrow">
            YOUR PERSONAL COLLECTION
          </span>

          <h1>My Wishlist</h1>

          <p>Pieces you've saved for another day.</p>
        </div>

        <div className="wishlist-count">
          <strong>{products.length}</strong>

          <span>
            {products.length === 1 ? "SAVED ITEM" : "SAVED ITEMS"}
          </span>
        </div>
      </header>

      <div className="wishlist-toolbar">
        <span>YOUR SAVED PRODUCTS</span>

        <span>
          {products.length}{" "}
          {products.length === 1 ? "product" : "products"}
        </span>
      </div>

      <div className="wishlist-grid">
        {products.map((item) => (
          <div className="wishlist-card" key={item._id}>
            <Item
              _id={item._id}
              name={item.name}
              image={item.image}
              price={item.price}
              stock={item.stock}
              category={item.category}
            />
          </div>
        ))}
      </div>

      <div className="wishlist-bottom">
        <div>
          <span className="wishlist-bottom-label">
            KEEP DISCOVERING
          </span>

          <p>Found something you love? Keep exploring.</p>
        </div>

        <Link to="/shop" className="wishlist-continue">
          Continue shopping <span>→</span>
        </Link>
      </div>
    </main>
  );
}
