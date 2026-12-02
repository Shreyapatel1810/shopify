import React, { useContext } from 'react'
import "./RelatedProducts.css"
import Item from '../Item/Item'
import { ShopContext } from '../../context/ShopContext'

const RelatedProducts = ({ product }) => {
  const { all_product = [] } = useContext(ShopContext);

  const related_products = all_product
    .filter((item) => item.category === product.category && item._id !== product._id)
    .slice(0, 4);

  if (related_products.length === 0) return null;

  return (
    <section className='relatedproducts container'>
      <div className="rp-head">
        <h2>Related products</h2>
        <span className="rp-bar" aria-hidden="true" />
        <p>More from the same category.</p>
      </div>

      <div className="product-grid">
        {related_products.map((item) => (
          <div className="rp-card" key={item._id}>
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

export default RelatedProducts