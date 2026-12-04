
import React, { useState } from "react";
import "./Description.css";
import Reviews from "../Reviews/Reviews";

export default function Description({ product }) {
    const [tab, setTab] = useState("description");

    const reviewCount = product?.numReviews || 0;

    return (
        <section className="descriptionbox container">
            <div className="descriptionbox-heading">
                <span className="descriptionbox-eyebrow">
                    THE DETAILS
                </span>
                <h2>Product Information</h2>
            </div>

            <div
                className="descriptionbox-navigator"
                role="tablist"
                aria-label="Product information"
            >
                <button
                    type="button"
                    id="description-tab"
                    role="tab"
                    aria-selected={tab === "description"}
                    aria-controls="description-panel"
                    className={`descriptionbox-nav-box ${
                        tab === "description" ? "active" : ""
                    }`}
                    onClick={() => setTab("description")}
                >
                    Description
                </button>

                <button
                    type="button"
                    id="reviews-tab"
                    role="tab"
                    aria-selected={tab === "reviews"}
                    aria-controls="reviews-panel"
                    className={`descriptionbox-nav-box ${
                        tab === "reviews" ? "active" : ""
                    }`}
                    onClick={() => setTab("reviews")}
                >
                    Reviews
                    <span className="descriptionbox-review-count">
                        {reviewCount}
                    </span>
                </button>
            </div>

            <div
                className="descriptionbox-description"
                role="tabpanel"
                id={tab === "description" ? "description-panel" : "reviews-panel"}
                aria-labelledby={tab === "description" ? "description-tab" : "reviews-tab"}
            >
                {tab === "description" ? (
                    <div className="descriptionbox-content">
                        <span className="descriptionbox-content-label">
                            ABOUT THIS PRODUCT
                        </span>

                        <p>
                            {product?.description ||
                                "No description available for this product."}
                        </p>
                    </div>
                ) : (
                    <div className="descriptionbox-reviews">
                        <Reviews productId={product?._id} />
                    </div>
                )}
            </div>
        </section>
    );
}
