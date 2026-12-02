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

  const randomIds = useMemo(() => {
    return shuffle(all_product.map((p) => p._id)).slice(0, HOME_LIMIT);
  }, [idKey]);

  const shown = randomIds
    .map((id) => all_product.find((p) => p._id === id))
    .filter(Boolean);

  const hasMore = all_product.length > HOME_LIMIT;

  return (
    <section className="allproducts container">
      <div className="allproducts-head">
        <div className="allproducts-title">
          <h1>All Products</h1>
          <span className="allproducts-bar" aria-hidden="true" />
          <p>Simple, well-made essentials for men, women and kids.</p>
        </div>

        {hasMore && !loading && (
          <Link to="/shop" className="allproducts-viewall">
            View all {all_product.length} products
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>

      {loading && <p className="allproducts-msg">Loading products...</p>}

      {!loading && all_product.length === 0 && (
        <p className="allproducts-msg">No products yet.</p>
      )}

      {!loading && all_product.length > 0 && (
        <div className="product-grid">
          {shown.map((item) => (
            <div className="product-card" key={item._id}>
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
      )}
    </section>
  );
};

export default AllProducts;