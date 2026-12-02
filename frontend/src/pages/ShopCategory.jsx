import React, { useContext, useState } from 'react'
import { useParams } from 'react-router-dom';
import '../style/ShopCategory.css'
import { ShopContext } from '../context/ShopContext';
import useCategories from '../utils/useCategories';
import Item from '../components/Item/Item.jsx';

const ShopCategory = () => {
  const { slug } = useParams();
  const { all_product = [], loading } = useContext(ShopContext);
  const { categories } = useCategories();
  const [sort, setSort] = useState("default");

  const current = categories.find((c) => c.slug === slug);
  const products = all_product.filter((item) => item.category === slug);
  if (sort === "low") products.sort((a, b) => a.price - b.price);
  if (sort === "high") products.sort((a, b) => b.price - a.price);

  return (
    <div className='shop-category container'>
      <div className='shopcategory-head'>
        <div className='shopcategory-heading'>
          <h1 className='shopcategory-title'>{current?.name || slug}</h1>
          <span className='shopcategory-bar' aria-hidden="true" />
          <p className='shopcategory-count'>
            Showing <span>{products.length}</span> products
          </p>
        </div>

        <label className='shopcategory-sort'>
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="default">Featured</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
        </label>
      </div>

      <div className="product-grid">
        {products.map((item) => (
          <div className="shopcategory-card" key={item._id}>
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

      {!loading && products.length === 0 && (
        <p className="shopcategory-empty">No products in this category yet.</p>
      )}
    </div>
  )
}

export default ShopCategory;