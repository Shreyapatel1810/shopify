
import React, { useContext } from 'react'
import { Link } from 'react-router-dom'
import './RelatedProducts.css'
import Item from '../Item/Item'
import { ShopContext } from '../../context/ShopContext'

const RelatedProducts = ({ product }) => {
    const { all_product = [] } = useContext(ShopContext)

    if (!product) return null

    const related_products = all_product
        .filter(
            (item) =>
                item.category === product.category &&
                item._id !== product._id
        )
        .slice(0, 4)

    if (related_products.length === 0) return null

    return (
        <section className="relatedproducts container">

            <div className="rp-head">
                <div className="rp-heading-content">
                    <span className="rp-eyebrow">
                        COMPLETE YOUR LOOK
                    </span>

                    <h2>
                        You May Also <span>Like</span>
                    </h2>

                    <p>
                        Explore more styles selected from the same collection.
                    </p>
                </div>

                <Link
                    to={`/category/${encodeURIComponent(product.category)}`}
                    className="rp-view-all"
                >
                    Explore More <span>↗</span>
                </Link>
            </div>

            <div className="rp-divider">
                <span />
            </div>

            <div className="product-grid rp-grid">
                {related_products.map((item, index) => (
                    <div
                        className="rp-card"
                        key={item._id}
                        style={{ '--rp-delay': `${index * 0.1}s` }}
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

            <div className="rp-bottom-note">
                <span>✦</span>
                <p>DISCOVER MORE. DEFINE YOUR STYLE.</p>
                <span>✦</span>
            </div>

        </section>
    )
}

export default RelatedProducts
