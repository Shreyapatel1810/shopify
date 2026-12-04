
import React, { useContext, useMemo } from "react";
import { Link } from "react-router-dom";
import "./NewCollection.css";

import Item from "../Item/Item";
import { ShopContext } from "../../context/ShopContext";

export default function NewCollection() {
  const { all_product = [], loading } = useContext(ShopContext);

  const newCollections = useMemo(() => {
    return [...all_product]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      )
      .slice(0, 8);
  }, [all_product]);

  if (loading || newCollections.length === 0) return null;

  return (
    <section id="new-collection" className="new-collection">
      <div className="nc-container">

        {/* Section heading */}
        <div className="nc-header">
          <div className="nc-heading-content">
            <span className="nc-eyebrow">
              <span className="nc-eyebrow-line" />
              THE LATEST EDIT
            </span>

            <h2>
              New <span>Arrivals.</span>
            </h2>

            <p>
              Fresh styles, timeless details.
              Find your next favourite look.
            </p>
          </div>

          <Link to="/shop?sort=newest" className="nc-viewall">
            <span>Discover all</span>
            <span className="nc-viewall-arrow">↗</span>
          </Link>
        </div>

        {/* Product grid */}
        <div className="nc-products">
          {newCollections.map((item, index) => (
            <div
              className="nc-product"
              key={item._id}
              style={{ "--nc-index": index }}
            >
              <Item {...item} />
            </div>
          ))}
        </div>

        {/* Bottom link */}
        <div className="nc-bottom">
          <span>CURATED FOR YOUR EVERYDAY STYLE</span>

          <Link to="/shop?sort=newest">
            VIEW THE COLLECTION <span>→</span>
          </Link>
        </div>

      </div>
    </section>
  );
}
