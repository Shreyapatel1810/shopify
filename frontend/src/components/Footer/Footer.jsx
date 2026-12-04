
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './Footer.css'
import useCategories from '../../utils/useCategories'
import instagram_icon from '../../assets/instagram.png'
import facebook_icon from '../../assets/facebook.png'
import whatsapp_icon from '../../assets/whatsapp.png'

const socials = [
    { icon: instagram_icon, label: 'Instagram', href: '#' },
    { icon: facebook_icon, label: 'Facebook', href: '#' },
    { icon: whatsapp_icon, label: 'WhatsApp', href: '#' },
]

const accountLinks = [
    { to: '/profile', label: 'My Profile' },
    { to: '/my-orders', label: 'My Orders' },
    { to: '/wishlist', label: 'My Wishlist' },
    { to: '/cart', label: 'Shopping Bag' },
]

const helpLinks = [
    { to: '/info/about', label: 'About us' },
    { to: '/info/contact', label: 'Contact us' },
    { to: '/info/shipping', label: 'Shipping policy' },
    { to: '/info/returns', label: 'Returns & refunds' },
    { to: '/info/privacy', label: 'Privacy policy' },
    { to: '/info/terms', label: 'Terms & conditions' },
]

export default function Footer() {
    const { categories } = useCategories()
    const ref = useRef(null)
    const [shown, setShown] = useState(false)

    useEffect(() => {
        const el = ref.current
        if (!el) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShown(true)
                    observer.disconnect()
                }
            },
            { threshold: 0.12 }
        )

        observer.observe(el)
        return () => observer.disconnect()
    }, [])

    return (
        <footer
            ref={ref}
            className={`footer ${shown ? 'footer-in' : ''}`}
        >
            <div className="footer-topline" />

            <div className="footer-inner container">

                {/* Brand section */}
                <div className="footer-brand footer-anim" style={{ '--d': 0 }}>
                    <Link to="/" className="footer-logo">
                        <span className="footer-logo-mark">S</span>
                        <span className="footer-logo-name">Shopify<span>.</span></span>
                    </Link>

                    <p className="footer-description">
                        Discover timeless styles and everyday essentials.
                        Thoughtfully selected for men, women and kids.
                    </p>

                    <div className="footer-social-icon">
                        {socials.map((social, index) => (
                            <a
                                key={social.label}
                                href={social.href}
                                className="footer-icon-container"
                                style={{ '--d': 3 + index * 0.5 }}
                                aria-label={social.label}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <img src={social.icon} alt="" />
                            </a>
                        ))}
                    </div>

                    <span className="footer-brand-note">
                        STYLE THAT FEELS LIKE YOU
                    </span>
                </div>

                {/* Shop section */}
                <nav
                    className="footer-col footer-anim"
                    style={{ '--d': 1 }}
                    aria-label="Shop"
                >
                    <h3>Explore</h3>
                    <ul>
                        <li><Link to="/shop">All Products</Link></li>
                        {categories.map((category) => (
                            <li key={category.slug}>
                                <Link to={`/category/${category.slug}`}>
                                    {category.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* Account section */}
                <nav
                    className="footer-col footer-anim"
                    style={{ '--d': 2 }}
                    aria-label="Account"
                >
                    <h3>Your Account</h3>
                    <ul>
                        {accountLinks.map((link) => (
                            <li key={link.to}>
                                <Link to={link.to}>{link.label}</Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* Help section */}
                <nav
                    className="footer-col footer-anim"
                    style={{ '--d': 3 }}
                    aria-label="Customer Care"
                >
                    <h3>Customer Care</h3>
                    <ul>
                        {helpLinks.map((link) => (
                            <li key={link.to}>
                                <Link to={link.to}>{link.label}</Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            {/* Bottom section */}
            <div className="footer-bottom">
                <div className="footer-bottom-inner container">
                    <p>
                        © {new Date().getFullYear()} Shopify. All rights reserved.
                    </p>

                    <Link to="/" className="footer-back-top">
                        Back to top <span>↑</span>
                    </Link>

                    <p className="footer-bottom-tagline">
                        MADE FOR EVERY YOU.
                    </p>
                </div>
            </div>
        </footer>
    )
}
