import React, { useContext } from 'react'
import { Link } from 'react-router-dom'
import './NewCollection.css'
import Item from '../Item/Item'
import { ShopContext } from '../../context/ShopContext'

export default function NewCollection() {
  const { all_product = [] } = useContext(ShopContext);
  const new_collections = all_product.slice(0, 8);

  if (new_collections.length === 0) return null;

  return (
    <section id="new-collection" className="new-collection container">
      <div className="nc-head">
        <div className="nc-title">
          <h2>New collection</h2>
          <span className="nc-bar" aria-hidden="true" />
          <p>Latest arrivals for men, women and kids.</p>
        </div>

        <Link to="/shop?sort=newest" className="nc-viewall">
          View all products
          <span className="nc-arrow" aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="product-grid">
        {new_collections.map((item) => (
          <div className="nc-card" key={item._id}>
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
    </section>
  )
}