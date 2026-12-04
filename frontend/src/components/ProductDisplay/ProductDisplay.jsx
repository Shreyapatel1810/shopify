import React, { useContext, useEffect, useState } from 'react'
import "./ProductDisplay.css"
import star_icon from "../../assets/star_icon.png"
import star_dull_icon from "../../assets/star_dull_icon.png";
import { ShopContext } from '../../context/ShopContext'
import { toSrc, getImages } from '../../utils/imageUtils'
import toast from 'react-hot-toast';
import useLiveStock from '../../hooks/useLiveStock';
import { cartKey } from '../../utils/cartKey';
import { availableOf } from '../../utils/pricing';
import { useNavigate } from 'react-router-dom';
import SizeGuide from '../SizeGuide/SizeGuide';
import { sizesFor } from '../../utils/sizes';

const MAX_QTY = 10;

const ProductDisplay = (props) => {
  const { product } = props;
  const { addTocart, cartItem, isWishlisted, toggleWishlist } = useContext(ShopContext);
  const [size, setSize] = useState("M");
  const [added, setAdded] = useState(false);
  const [active, setActive] = useState(0);
  const [live, setLive] = useState(null); // latest socket payload for this product
  const navigate = useNavigate();

  useLiveStock((payload) => {
    if (product && String(product._id) === String(payload.productId)) setLive(payload);
  });

  useEffect(() => {
    setLive(null);
  }, [product?._id, product?.stock, product?.sizes]);

  useEffect(() => {
  setSize("M");
  setActive(0);
}, [product?._id]);

  if (!product) return <p className="container">Loading...</p>;

  const images = getImages(product).map(toSrc);
  const mainImg = images[active] || images[0] || "";

  // Use live data when we have it
  const sizeRows = live?.sizes?.length ? live.sizes : product.sizes || [];
  const sized = sizeRows.length > 0;
  const sizeOptions = sized ? sizeRows.map((s) => s.size) : sizesFor(product.category);

  // If the chosen size doesn't exist for this product, pick the first one in stock
  const activeSize = sizeOptions.includes(size)
    ? size
    : (sized && sizeRows.find((s) => availableOf(s) > 0)?.size) || sizeOptions[0];

  const row = sized ? sizeRows.find((s) => s.size === activeSize) : null;

  const available = sized
    ? availableOf(row)
    : availableOf({
      stock: live?.stock ?? product.stock,
      reservedStock: live?.reservedStock ?? product.reservedStock,
    });

  const price = sized ? Number(row?.price ?? product.price) : Number(product.price);
  const outOfStock = available <= 0;
  const lowStock = available > 0 && available <= 5;

  const lineQty = Number(cartItem?.[cartKey(product._id, activeSize)] ?? 0);
  const liked = isWishlisted(product._id);

  const handleAdd = async () => {
    if (outOfStock) return;

    if (lineQty >= MAX_QTY) {
      toast.error(`You can order up to ${MAX_QTY} of this item per size`);
      return;
    }
    if (lineQty >= available) {
      toast.error(`Only ${available} available in size ${activeSize}, and you already have ${lineQty} in your cart`);
      return;
    }

    const ok = await addTocart(product._id, activeSize);
    if (ok) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
      toast.success(`Added to cart (size ${activeSize})`);
    }
  };

  const handleBuyNow = async () => {
    if (outOfStock) return;

    if (!localStorage.getItem("token")) {
      toast.error("Please log in to place an order");
      navigate("/login");
      return;
    }

    // already in the cart for this size: just go to checkout
    if (lineQty > 0) {
      navigate("/checkout");
      return;
    }

    const ok = await addTocart(product._id, activeSize);
    if (ok) navigate("/checkout");
  };

  return (
    <div className='productdisplay container'>
      <div className="productdisplay-left">
        <div className="productdisplay-img-list">
          {images.map((src, i) => (
            <img
              key={i}
              src={src}
              alt={`${product.name} ${i + 1}`}
              className={i === active ? "active" : ""}
              onClick={() => setActive(i)}
            />
          ))}
        </div>
        <div className='productdisplay-img'>
          {mainImg ? (
            <img className='productdisplay-main-img' src={mainImg} alt={product.name} />
          ) : (
            <p>No image</p>
          )}
        </div>
      </div>
      <div className="productdisplay-right">
        <h1>{product.name}</h1>
        <div className="productdisplay-right-star">
          {[1, 2, 3, 4, 5].map((n) => (
            <img
              key={n}
              src={n <= Math.round(product.rating || 0) ? star_icon : star_dull_icon}
              alt=""
            />
          ))}
          <p>({product.numReviews || 0} {product.numReviews === 1 ? "review" : "reviews"})</p>
        </div>
        <div className="productdisplay-right-prices">
          <div className="productdisplay-right-price-new">₹{price.toFixed(2)}</div>
        </div>

        {outOfStock ? (
          <p className="stock-msg stock-out">
            {sized ? `Size ${activeSize} is out of stock` : "Out of stock"}
          </p>
        ) : lowStock ? (
          <p className="stock-msg stock-low">Only {available} left!</p>
        ) : (
          <p className="stock-msg stock-in">In stock</p>
        )}

        <p className="productdisplay-right-description">
          {product.description || "No description available."}
        </p>
        <div className='productdisplay-right-size'>
          <div className="productdisplay-size-head">
  <h2>Select Size</h2>
  <SizeGuide highlight={activeSize} category={product.category} />
</div>
          <div className="productdisplay-right-sizes">
            {sizeOptions.map((s) => {
              const soldOut = sized && availableOf(sizeRows.find((r) => r.size === s)) <= 0;
              return (
                <button
                  key={s}
                  type="button"
                  className={activeSize === s ? "selected" : ""}
                  aria-pressed={activeSize === s}
                  disabled={soldOut}
                  title={soldOut ? "Out of stock" : ""}
                  style={soldOut ? { opacity: 0.4, textDecoration: "line-through" } : undefined}
                  onClick={() => setSize(s)}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div className="productdisplay-actions">
          <button
            className="btn btn-primary productdisplay-add"
            onClick={handleAdd}
            disabled={outOfStock}
          >
            {outOfStock ? "OUT OF STOCK" : added ? "ADDED ✓" : "ADD TO CART"}
          </button>

          <button
            type="button"
            className="productdisplay-buy"
            onClick={handleBuyNow}
            disabled={outOfStock}
          >
            BUY NOW
          </button>

          <button
            type="button"
            className={`productdisplay-heart ${liked ? "liked" : ""}`}
            aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={liked}
            title={liked ? "Remove from wishlist" : "Add to wishlist"}
            onClick={() => toggleWishlist(product._id)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path
                d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2 0 3.5 1.1 4.3 2.4h2.6c.8-1.3 2.3-2.4 4.3-2.4 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z"
                fill={liked ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>



        <div className="productdisplay-meta">
          <p className="productdisplay-right-category">
            <span>Category:</span> {product.category}
          </p>
          <p className="productdisplay-right-category">
            <span>Tags:</span> Modern, Latest, Trend
          </p>
        </div>
      </div>
    </div>
  )
}

export default ProductDisplay