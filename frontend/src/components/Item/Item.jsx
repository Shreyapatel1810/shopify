import React, { useContext, useEffect, useRef, useState } from 'react'
import './Item.css';
import { Link } from 'react-router-dom';
import { getThumb } from '../../utils/imageUtils';
import { ShopContext } from '../../context/ShopContext';

const Item = (props) => {
  const thumb = getThumb(props);
  const { isWishlisted, toggleWishlist } = useContext(ShopContext);
  const liked = isWishlisted(props._id);

  // reveal when the card scrolls into view
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`item-card ${shown ? "item-in" : ""}`}
      style={props.style}
    >
      <Link to={`/product/${props._id}`} className="item" onClick={() => window.scrollTo(0, 0)}>
        <div className="item-image">
          {thumb ? (
            <img src={thumb} alt={props.name} loading="lazy" />
          ) : (
            <span>No image</span>
          )}
        </div>
        <div className="item-info">
          <p className="item-name">{props.name}</p>
          <div className="item-price">
            <span className="item-price-new">₹{Number(props.price).toFixed(2)}</span>
          </div>
        </div>
      </Link>

      <button
        type="button"
        className={`item-heart ${liked ? "liked" : ""}`}
        aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={liked}
        onClick={() => toggleWishlist(props._id)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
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
  )
}

export default Item