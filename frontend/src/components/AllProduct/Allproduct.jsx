import React, { useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import './Allproduct.css';
import { ShopContext } from '../../context/ShopContext';
import Item from '../Item/Item';

const HOME_LIMIT = 8;

const shuffle = (list) => {
  const a = [...list];

  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }

  return a;
};

const AllProducts = () => {
  const { all_product = [], loading } = useContext(ShopContext);

  const idKey = all_product.map((p) => p._id).join(',');

  // Pick random product ids once per product list (stable across re-renders)
  const randomIds = useMemo(() => {
    return shuffle(all_product.map((p) => p._id)).slice(0, HOME_LIMIT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey]);

  // Always use the latest product data (stock, price, etc.) for the picked ids
  const shown = useMemo(
    () =>
      randomIds
        .map((id) => all_product.find((p) => p._id === id))
        .filter(Boolean),
    [randomIds, all_product]
  );

  const hasMore = all_product.length > HOME_LIMIT;

  return (
    <section className="allproducts">
      <div className="allproducts-inner">

        <div className="allproducts-head">
          <div className="allproducts-title">
            <span className="allproducts-eyebrow">
              CURATED FOR EVERYDAY
            </span>

            <h1>Explore Our Collection<span>.</span></h1>

            <p>
              Thoughtfully selected essentials for every style,
              every day and every generation.
            </p>
          </div>

          {!loading && hasMore && (
            <Link to="/shop" className="allproducts-viewall">
              <span>Discover all products</span>
              <span className="viewall-arrow" aria-hidden="true">↗</span>
            </Link>
          )}
        </div>

        <div className="allproducts-divider">
          <span>THE COLLECTION</span>
          <span>
            {!loading && `${all_product.length} PRODUCTS`}
          </span>
        </div>

        {loading && (
          <div className="allproducts-msg">
            <span className="allproducts-loader" />
            <p>Curating your collection...</p>
          </div>
        )}

        {!loading && all_product.length === 0 && (
          <div className="allproducts-msg">
            <p>No products available right now.</p>
          </div>
        )}

        {!loading && shown.length > 0 && (
          <div className="product-grid">
            {shown.map((item, index) => (
              <div
                className="product-card"
                key={item._id}
                style={{ '--card-index': index }}
              >
                {/* Pass ALL product fields so Item can detect kids products
                    (category, gender, tags...) and pick the right sizes */}
                <Item {...item} />
              </div>
            ))}
          </div>
        )}

        {!loading && hasMore && (
          <div className="allproducts-bottom">
            <span>FIND SOMETHING THAT FEELS LIKE YOU</span>
            <Link to="/shop">
              Explore the full collection <span aria-hidden="true">↗</span>
            </Link>
          </div>
        )}

      </div>
    </section>
  );
};

export default AllProducts;