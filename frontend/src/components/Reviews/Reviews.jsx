import React, { useContext, useEffect, useState } from 'react'
import './Reviews.css'
import { ShopContext } from '../../context/ShopContext'

const API_URL = "http://localhost:5000/api"; // same port as ShopContext

const Stars = ({ value }) => (
  <span className="stars">
    {[1, 2, 3, 4, 5].map((n) => (
      <span key={n} className={n <= Math.round(value) ? "star on" : "star"}>★</span>
    ))}
  </span>
);

export default function Reviews({ productId }) {
  const { currentUser } = useContext(ShopContext);
  const [reviews, setReviews] = useState([]);
  const [average, setAverage] = useState(0);
  const [count, setCount] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [checking, setChecking] = useState(true);

  const applyProduct = (p) => {
    setReviews(p.reviews || []);
    setAverage(p.rating || 0);
    setCount(p.numReviews || 0);
  };

  // load product reviews
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/products/${productId}`);
        const data = await res.json();
        if (data.success) applyProduct(data.product);
      } catch (error) {
        console.error("Load reviews error:", error);
      }
    };
    load();
  }, [productId]);

  // check whether this user has purchased the product
  useEffect(() => {
    const checkEligibility = async () => {
      const token = localStorage.getItem("token");
      if (!currentUser || !token) {
        setCanReview(false);
        setChecking(false);
        return;
      }
      setChecking(true);
      try {
        const res = await fetch(`${API_URL}/products/${productId}/can-review`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setCanReview(res.ok && data.success ? data.canReview : false);
      } catch (error) {
        console.error("Eligibility error:", error);
        setCanReview(false);
      }
      setChecking(false);
    };
    checkEligibility();
  }, [productId, currentUser]);

  const myReview = currentUser
    ? reviews.find((r) => r.user === currentUser.id)
    : null;

  useEffect(() => {
    if (myReview) {
      setRating(myReview.rating);
      setComment(myReview.comment);
    }
  }, [myReview?._id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/products/${productId}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(myReview ? "Review updated" : "Thanks for your review!");
        applyProduct(data.product);
      } else {
        setMessage(data.message || "Could not save review");
      }
    } catch {
      setMessage("Server error");
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete your review?")) return;
    try {
      const res = await fetch(`${API_URL}/products/${productId}/reviews`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const data = await res.json();
      if (data.success) {
        setRating(5);
        setComment("");
        setMessage("");
        applyProduct(data.product);
      } else {
        alert(data.message || "Delete failed");
      }
    } catch {
      alert("Server error");
    }
  };

  const renderForm = () => {
    if (!currentUser) {
      return <p className="reviews-login">Please log in to write a review.</p>;
    }
    if (checking) {
      return <p className="reviews-login">Checking purchase...</p>;
    }
    if (!canReview) {
      return (
        <p className="reviews-login">
          Only customers who purchased and received this product can write a review.
        </p>
      );
    }
    return (
      <form className="reviews-form" onSubmit={handleSubmit}>
        <h4>{myReview ? "Edit your review" : "Write a review"}</h4>
        <div className="reviews-rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={n <= rating ? "star on" : "star"}
              onClick={() => setRating(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
            >
              ★
            </button>
          ))}
        </div>
        <textarea
          rows={4}
          maxLength={500}
          placeholder="Share your experience with this product"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          required
        />
        <button type="submit" className="reviews-submit" disabled={loading}>
          {loading ? "Saving..." : myReview ? "Update review" : "Submit review"}
        </button>
        {message && <p className="reviews-msg">{message}</p>}
      </form>
    );
  };

  return (
    <div className="reviews">
      <div className="reviews-summary">
        <h3>{average || "–"}</h3>
        <div>
          <Stars value={average} />
          <p>{count} {count === 1 ? "review" : "reviews"}</p>
        </div>
      </div>

      {renderForm()}

      <div className="reviews-list">
        {reviews.length === 0 && <p className="reviews-empty">No reviews yet. Be the first!</p>}
        {reviews.map((r) => (
          <div key={r._id} className="review">
            <div className="review-head">
              <strong>{r.name}</strong>
              <Stars value={r.rating} />
              <span className="review-date">
                {new Date(r.createdAt).toLocaleDateString()}
              </span>
              {currentUser && r.user === currentUser.id && (
                <button className="review-delete" onClick={handleDelete}>
                  Delete
                </button>
              )}
            </div>
            <p>{r.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
}