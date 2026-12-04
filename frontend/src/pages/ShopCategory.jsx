
import React, { useContext, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../style/ShopCategory.css';
import { ShopContext } from '../context/ShopContext';
import useCategories from '../utils/useCategories';
import Item from '../components/Item/Item.jsx';

const ShopCategory = () => {
  const { slug } = useParams();
  const { all_product = [], loading } = useContext(ShopContext);
  const { categories = [] } = useCategories();

  const [sort, setSort] = useState('default');

  const current = categories.find(
    (category) =>
      String(category.slug).toLowerCase() === String(slug || '').toLowerCase()
  );

  const products = useMemo(() => {
    const filtered = all_product.filter(
      (item) =>
        String(item.category || '').toLowerCase() ===
        String(slug || '').toLowerCase()
    );

    if (sort === 'low') {
      return [...filtered].sort(
        (a, b) => Number(a.price || 0) - Number(b.price || 0)
      );
    }

    if (sort === 'high') {
      return [...filtered].sort(
        (a, b) => Number(b.price || 0) - Number(a.price || 0)
      );
    }

    return filtered;
  }, [all_product, slug, sort]);

  const categoryName = current?.name || slug || 'Collection';

  return (
    <main className="shop-category">
      <div className="shopcategory-inner">

        {/* Page heading */}
        <div className="shopcategory-head">
          <div className="shopcategory-heading">
            <span className="shopcategory-eyebrow">
              THE COLLECTION
            </span>

            <h1 className="shopcategory-title">
              {categoryName}<span>.</span>
            </h1>

            <p className="shopcategory-description">
              Explore thoughtfully selected pieces made for your everyday style.
            </p>
          </div>

          <div className="shopcategory-controls">
            <div className="shopcategory-count">
              <span className="shopcategory-count-number">
                {loading ? '—' : products.length}
              </span>
              <span>Products</span>
            </div>

            <label className="shopcategory-sort">
              <span>Sort by</span>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort products"
              >
                <option value="default">Featured</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </label>
          </div>
        </div>

        {/* Collection divider */}
        <div className="shopcategory-divider">
          <span>CURATED FOR YOU</span>
          <span>{categoryName}</span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="shopcategory-message">
            <span className="shopcategory-loader" />
            <p>Loading collection...</p>
          </div>
        )}

        {/* Products */}
        {!loading && products.length > 0 && (
          <div className="shopcategory-grid">
            {products.map((item, index) => (
              <div
                className="shopcategory-card"
                key={item._id}
                style={{ '--card-index': index }}
              >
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

        {/* Empty state */}
        {!loading && products.length === 0 && (
          <div className="shopcategory-empty">
            <span className="shopcategory-empty-mark">✳</span>
            <h2>Nothing here just yet.</h2>
            <p>
              We're preparing this collection. Please check back soon.
            </p>
            <Link to="/shop" className="shopcategory-back">
              Explore all products <span>↗</span>
            </Link>
          </div>
        )}

        {/* Bottom note */}
        {!loading && products.length > 0 && (
          <div className="shopcategory-bottom">
            <span>THOUGHTFULLY SELECTED. MADE TO BE WORN.</span>
          </div>
        )}

      </div>
    </main>
  );
};

export default ShopCategory;
