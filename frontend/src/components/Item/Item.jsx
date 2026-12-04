
import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getThumb } from "../../utils/imageUtils";
import { ShopContext } from "../../context/ShopContext";
import {
  ADULT_SIZES,
  KID_SIZES,
  isKidSlug,
} from "../../utils/sizes";

import "./Item.css";

// Convert strings, arrays and objects into searchable text
const toText = (value) => {
  if (!value) return "";

  if (typeof value === "string") return value;

  if (Array.isArray(value)) {
    return value.map(toText).join(" ");
  }

  if (typeof value === "object") {
    return [
      value.slug,
      value.name,
      value.title,
      value.category,
      value.label,
    ]
      .map(toText)
      .join(" ");
  }

  return String(value);
};

// Read category information from product fields
const getProductText = (product) => {
  const fieldsText = Object.entries(product)
    .filter(([key]) =>
      /categ|gender|age|type|tag|section|collection/i.test(key)
    )
    .map(([, value]) => toText(value))
    .join(" ");

  return `${fieldsText} ${product.name || ""}`;
};

const Item = (props) => {
  const { _id, name, price, stock } = props;

  const {
    addTocart,
    wishlistIds = [],
    toggleWishlist,
  } = useContext(ShopContext);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState(ADULT_SIZES[1]);
  const [adding, setAdding] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Detect whether this product belongs to Kids
  const categoryText = getProductText(props);
  const kidsProduct = isKidSlug(categoryText);

  const sizes = kidsProduct ? KID_SIZES : ADULT_SIZES;

  // Check wishlist using the IDs from ShopContext
  const isWishlisted = wishlistIds.some(
    (id) => String(id) === String(_id)
  );

  const numericStock = Number(stock ?? 0);
  const isSoldOut = numericStock <= 0;

  const productImage = getThumb(props);

  useEffect(() => {
    setQuickAddOpen(false);
    setSelectedSize(kidsProduct ? KID_SIZES[0] : ADULT_SIZES[1]);
    setFeedback("");
    setAdding(false);
    setWishlistLoading(false);
    setImageLoaded(false);
    setImageError(false);
  }, [_id, kidsProduct]);

  // Add or remove product from wishlist
  const handleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (wishlistLoading) return;

    setWishlistLoading(true);

    try {
      await toggleWishlist(_id);
    } catch (error) {
      console.error("Wishlist button error:", error);
    } finally {
      setWishlistLoading(false);
    }
  };

  // Open or close Quick Add
  const toggleQuickAdd = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (isSoldOut) return;

    setQuickAddOpen((previous) => !previous);
    setFeedback("");
  };

  // Add product to cart
  const handleQuickAdd = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (adding || isSoldOut) return;

    if (!selectedSize) {
      setFeedback("Please select a size.");
      return;
    }

    setAdding(true);
    setFeedback("");

    try {
      const result = await addTocart(_id, selectedSize);

      if (result === false) {
        setFeedback("Could not add this item. Please try again.");
      } else {
        setFeedback(`${selectedSize} added to your bag`);
      }
    } catch (error) {
      console.error("Quick add error:", error);
      setFeedback("Something went wrong. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="item-card item-visible">
      <div className="item-image-wrap">
        {!imageLoaded && !imageError && (
          <div className="item-image-skeleton" />
        )}

        {imageError || !productImage ? (
          <div className="item-image-error">
            Image unavailable
          </div>
        ) : (
          <Link
            to={`/product/${_id}`}
            className="item-image-link"
            aria-label={`View ${name}`}
          >
            <img
              src={productImage}
              alt={name || "Product"}
              className={`item-image ${imageLoaded ? "loaded" : ""}`}
              loading="lazy"
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
            />
          </Link>
        )}

        {isSoldOut && (
          <span className="item-sold-out">Sold Out</span>
        )}

        {/* Wishlist button */}
        <button
          type="button"
          className={`item-wishlist-btn ${
            isWishlisted ? "active" : ""
          }`}
          onClick={handleWishlist}
          disabled={wishlistLoading}
          aria-label={
            isWishlisted
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
          aria-pressed={isWishlisted}
        >
          {isWishlisted ? "♥" : "♡"}
        </button>

        {/* Quick Add button */}
        <button
          type="button"
          className="item-quick-add-trigger"
          onClick={toggleQuickAdd}
          disabled={isSoldOut}
        >
          {isSoldOut
            ? "Sold Out"
            : quickAddOpen
            ? "Close"
            : "Quick Add +"}
        </button>

        {/* Quick Add panel */}
        {quickAddOpen && !isSoldOut && (
          <div
            className="item-quick-add-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="item-quick-add-heading">
              <span>Select Size</span>
              <span>{kidsProduct ? "Kids" : "Adult"}</span>
            </div>

            <div className="item-size-options">
              {sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`item-size-option ${
                    selectedSize === size ? "selected" : ""
                  }`}
                  onClick={() => {
                    setSelectedSize(size);
                    setFeedback("");
                  }}
                >
                  {size}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="item-add-to-bag"
              onClick={handleQuickAdd}
              disabled={adding}
            >
              {adding ? "Adding..." : "ADD TO BAG"}
            </button>

            {feedback && (
              <p className="item-quick-add-feedback">
                {feedback}
              </p>
            )}
          </div>
        )}

        <Link
          to={`/product/${_id}`}
          className="item-view-overlay"
          aria-label={`View ${name}`}
        >
          View Product
        </Link>
      </div>

      {/* Product information */}
      <div className="item-info">
        <Link
          to={`/product/${_id}`}
          className="item-name"
        >
          {name}
        </Link>

        <p className="item-price">
          ₹{Number(price || 0).toLocaleString("en-IN")}
        </p>
      </div>
    </article>
  );
};

export default Item;
