
import React from "react";
import "./BredCrums.css";
import { Link } from "react-router-dom";

const categoryPath = {
    men: "/category/men",
    women: "/category/women",
    kid: "/category/kid",
    kids: "/category/kid",
};

const Chevron = () => (
    <svg
        className="bredcrums-sep"
        viewBox="0 0 24 24"
        width="13"
        height="13"
        aria-hidden="true"
    >
        <path
            d="M9 6l6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

export default function BredCrums({ product }) {
    if (!product) return null;

    const category = String(product.category || "").trim();
    const categoryKey = category.toLowerCase();
    const categoryUrl = categoryPath[categoryKey] || "/";

    return (
        <nav className="bredcrums container" aria-label="Breadcrumb">
            <Link to="/" className="bredcrums-home">
                Home
            </Link>

            <Chevron />

            <Link to={categoryUrl} className="bredcrums-category">
                {category || "Shop"}
            </Link>

            <Chevron />

            <span className="bredcrums-current" aria-current="page">
                {product.name || "Product"}
            </span>
        </nav>
    );
}
