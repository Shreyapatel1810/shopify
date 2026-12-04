
import React, { useContext, useEffect, useState } from 'react'
import './Reviews.css'
import { ShopContext } from '../../context/ShopContext'
import { API } from '../../utils/api'

const Stars = ({ value = 0 }) => (
    <span className="stars" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={n <= Math.round(value) ? 'star on' : 'star'}>
                ★
            </span>
        ))}
    </span>
)

export default function Reviews({ productId }) {
    const { currentUser } = useContext(ShopContext)

    const [reviews, setReviews] = useState([])
    const [average, setAverage] = useState(0)
    const [count, setCount] = useState(0)

    const [rating, setRating] = useState(5)
    const [comment, setComment] = useState('')
    const [message, setMessage] = useState('')

    const [loading, setLoading] = useState(false)
    const [canReview, setCanReview] = useState(false)
    const [checking, setChecking] = useState(true)

    const userId = currentUser?.id || currentUser?._id
    const token = () => localStorage.getItem('token')

    const applyProduct = (product) => {
        setReviews(product.reviews || [])
        setAverage(product.rating || 0)
        setCount(product.numReviews || 0)
    }

    // LOAD REVIEWS
    useEffect(() => {
        if (!productId) return

        let cancelled = false

        const loadReviews = async () => {
            setReviews([])
            setAverage(0)
            setCount(0)

            try {
                const res = await fetch(`${API}/products/${productId}`)
                const data = await res.json()

                if (!cancelled && data.success) {
                    applyProduct(data.product)
                }
            } catch (error) {
                console.error('Load reviews error:', error)
            }
        }

        loadReviews()

        return () => {
            cancelled = true
        }
    }, [productId])

    // CHECK VERIFIED PURCHASE ELIGIBILITY
    useEffect(() => {
        let cancelled = false

        const checkEligibility = async () => {
            setChecking(true)
            setCanReview(false)

            if (!userId || !token()) {
                setChecking(false)
                return
            }

            try {
                const res = await fetch(
                    `${API}/products/${productId}/can-review`,
                    {
                        headers: {
                            Authorization: `Bearer ${token()}`,
                        },
                    }
                )

                const data = await res.json()

                if (!cancelled) {
                    setCanReview(res.ok && data.success && data.canReview)
                }
            } catch (error) {
                console.error('Eligibility error:', error)

                if (!cancelled) setCanReview(false)
            } finally {
                if (!cancelled) setChecking(false)
            }
        }

        checkEligibility()

        return () => {
            cancelled = true
        }
    }, [productId, userId])

    // FIND CURRENT USER REVIEW
    const myReview = userId
        ? reviews.find((review) => String(review.user) === String(userId))
        : null

    useEffect(() => {
        setRating(myReview?.rating || 5)
        setComment(myReview?.comment || '')
        setMessage('')
    }, [myReview?._id, productId])

    // SUBMIT OR UPDATE REVIEW
    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!comment.trim()) {
            setMessage('Please write your review before submitting.')
            return
        }

        setLoading(true)
        setMessage('')

        try {
            const res = await fetch(
                `${API}/products/${productId}/reviews`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token()}`,
                    },
                    body: JSON.stringify({
                        rating,
                        comment: comment.trim(),
                    }),
                }
            )

            const data = await res.json()

            if (data.success) {
                applyProduct(data.product)
                setMessage(myReview ? 'Your review has been updated.' : 'Thank you for your review!')
            } else {
                setMessage(data.message || 'Could not save your review.')
            }
        } catch (error) {
            console.error('Submit review error:', error)
            setMessage('Server error. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    // DELETE REVIEW
    const handleDelete = async () => {
        if (!window.confirm('Are you sure you want to delete your review?')) {
            return
        }

        setLoading(true)

        try {
            const res = await fetch(
                `${API}/products/${productId}/reviews`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token()}`,
                    },
                }
            )

            const data = await res.json()

            if (data.success) {
                applyProduct(data.product)
                setRating(5)
                setComment('')
                setMessage('')
            } else {
                setMessage(data.message || 'Could not delete your review.')
            }
        } catch (error) {
            console.error('Delete review error:', error)
            setMessage('Server error. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    // REVIEW FORM
    const renderForm = () => {
        if (!userId) {
            return (
                <div className="reviews-notice">
                    <span>♡</span>
                    <p>Please log in to share your experience with this product.</p>
                </div>
            )
        }

        if (checking) {
            return (
                <div className="reviews-notice">
                    Checking your purchase eligibility...
                </div>
            )
        }

        if (!canReview) {
            return (
                <div className="reviews-notice">
                    <span>✦</span>
                    <p>
                        Reviews are available to customers who have purchased
                        and received this product.
                    </p>
                </div>
            )
        }

        return (
            <form className="reviews-form" onSubmit={handleSubmit}>
                <div className="reviews-form-heading">
                    <div>
                        <span className="reviews-eyebrow">YOUR EXPERIENCE</span>
                        <h4>{myReview ? 'Edit your review' : 'Write a review'}</h4>
                    </div>

                    <span className="reviews-verified">✓ Verified purchase</span>
                </div>

                <label className="reviews-label">Your rating</label>

                <div className="reviews-rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                        <button
                            key={n}
                            type="button"
                            className={n <= rating ? 'star on' : 'star'}
                            onClick={() => setRating(n)}
                            aria-label={`${n} star${n > 1 ? 's' : ''}`}
                            aria-pressed={rating === n}
                        >
                            ★
                        </button>
                    ))}
                </div>

                <label className="reviews-label" htmlFor="review-comment">
                    Your comments
                </label>

                <textarea
                    id="review-comment"
                    rows={4}
                    maxLength={500}
                    placeholder="Tell us what you think about the product..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                />

                <div className="reviews-form-footer">
                    <span>{comment.length}/500 characters</span>

                    <button
                        type="submit"
                        className="reviews-submit"
                        disabled={loading}
                    >
                        {loading
                            ? 'Saving...'
                            : myReview
                                ? 'Update review'
                                : 'Submit review'}
                    </button>
                </div>

                {message && (
                    <p className="reviews-msg" role="status">{message}</p>
                )}
            </form>
        )
    }

    return (
        <section className="reviews">
            <div className="reviews-heading">
                <div>
                    <span className="reviews-eyebrow">CUSTOMER FEEDBACK</span>
                    <h2>Reviews & <span>Ratings</span></h2>
                    <p>Real experiences from our customers.</p>
                </div>
            </div>

            <div className="reviews-summary">
                <div className="reviews-average">
                    <h3>{count ? Number(average).toFixed(1) : '–'}</h3>
                    <Stars value={average} />
                    <p>{count} {count === 1 ? 'review' : 'reviews'}</p>
                </div>

                <div className="reviews-summary-note">
                    <span>✦</span>
                    <p>Every review helps others make a better choice.</p>
                </div>
            </div>

            {renderForm()}

            <div className="reviews-list">
                <div className="reviews-list-heading">
                    <h3>Customer reviews</h3>
                    <span>{count} total</span>
                </div>

                {reviews.length === 0 && (
                    <div className="reviews-empty">
                        <span>☆</span>
                        <h4>No reviews yet</h4>
                        <p>Be the first to share your experience.</p>
                    </div>
                )}

                {reviews.map((review) => (
                    <article key={review._id} className="review">
                        <div className="review-head">
                            <div className="review-author">
                                <span className="review-avatar">
                                    {(review.name || 'C').charAt(0).toUpperCase()}
                                </span>

                                <div>
                                    <strong>{review.name || 'Customer'}</strong>
                                    <span className="review-customer-label">
                                        Customer
                                    </span>
                                </div>
                            </div>

                            <div className="review-details">
                                <Stars value={review.rating} />

                                <span className="review-date">
                                    {review.createdAt
                                        ? new Date(review.createdAt).toLocaleDateString()
                                        : ''}
                                </span>
                            </div>

                            {userId && String(review.user) === String(userId) && (
                                <button
                                    type="button"
                                    className="review-delete"
                                    onClick={handleDelete}
                                    disabled={loading}
                                >
                                    Delete review
                                </button>
                            )}
                        </div>

                        <p className="review-comment">{review.comment}</p>
                    </article>
                ))}
            </div>
        </section>
    )
}
