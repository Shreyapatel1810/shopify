import React, { useState } from 'react'
import './Description.css'
import Reviews from '../Reviews/Reviews';

export default function Description({ product }) {
    const [tab, setTab] = useState("description");

    return (
        <div className='descriptionbox container'>
            <div className="descriptionbox-navigator" role="tablist">
                <button
                    role="tab"
                    aria-selected={tab === "description"}
                    className={`descriptionbox-nav-box ${tab === "description" ? "" : "fade"}`}
                    onClick={() => setTab("description")}
                >
                    Description
                </button>
                <button
                    role="tab"
                    aria-selected={tab === "reviews"}
                    className={`descriptionbox-nav-box ${tab === "reviews" ? "" : "fade"}`}
                    onClick={() => setTab("reviews")}
                >
                    Reviews ({product?.numReviews || 0})
                </button>
            </div>
            <div className="descriptionbox-description" role="tabpanel">
                {tab === "description" ? (
                    <p>{product?.description || "No description available for this product."}</p>
                ) : (
                    <Reviews productId={product?._id} />
                )}
            </div>
        </div>
    )
}