import React, { useContext, useMemo } from "react";
import { Link } from "react-router-dom";

import "./Allproduct.css";
import { ShopContext } from "../../context/ShopContext";
import Item from "../Item/Item";

const HOME_LIMIT = 8;

const shuffle = (list) => {
  const array = [...list];

  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
};

const AllProducts = () => {
  const { all_product = [], loading } = useContext(ShopContext);

  const idKey = all_product.map((product) => product._id).join(",");

  // Select 8 random products whenever the product list changes
  const randomIds = useMemo(() => {
    return shuffle(all_product.map((product) => product._id)).slice(
      0,
      HOME_LIMIT
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey]);

  // Always get the latest product information
  const shownProducts = useMemo(() => {
    return randomIds
      .map((id) => all_product.find((product) => product._id === id))
      .filter(Boolean);
  }, [randomIds, all_product]);

  const hasMore = all_product.length > HOME_LIMIT;

  return (
    <section className="allproducts">
      <div className="allproducts-inner">

        {/* Section heading */}
        <div className="allproducts-header">
          <div className="allproducts-heading-content">
            <span className="allproducts-label">
              OUR COLLECTION
            </span>

            <h2 className="allproducts-title">
              Discover your <span>style.</span>
            </h2>

            <p className="allproducts-description">
              Explore everyday essentials and styles made for every
              occasion.
            </p>
          </div>

          {!loading && hasMore && (
            <Link to="/shop" className="allproducts-viewall">
              View all products
              <span aria-hidden="true">↗</span>
            </Link>
          )}
        </div>

        {/* Product count */}
        {!loading && all_product.length > 0 && (
          <div className="allproducts-meta">
            <span>Featured products</span>
            <span>{all_product.length} products</span>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="allproducts-state">
            <span className="allproducts-spinner" />
            <p>Loading products...</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && all_product.length === 0 && (
          <div className="allproducts-state">
            <p>No products available right now.</p>
          </div>
        )}

        {/* Product grid */}
        {!loading && shownProducts.length > 0 && (
          <div className="allproducts-grid">
            {shownProducts.map((product, index) => (
              <div
                className="allproducts-grid-item"
                key={product._id}
                style={{ "--item-index": index }}
              >
                <Item {...product} />
              </div>
            ))}
          </div>
        )}

        {/* Bottom link */}
        {!loading && hasMore && (
          <div className="allproducts-footer">
            <Link to="/shop" className="allproducts-footer-link">
              Explore the complete collection
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}

      </div>
    </section>
  );
};

export default AllProducts;