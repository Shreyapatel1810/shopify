import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './Footer.css'
import useCategories from '../../utils/useCategories'
import instagram_icon from '../../assets/instagram.png'
import facebook_icon from '../../assets/facebook.png'
import whatsapp_icon from '../../assets/whatsapp.png'

const socials = [
    { icon: instagram_icon, label: "Instagram", href: "#" },
    { icon: facebook_icon, label: "Facebook", href: "#" },
    { icon: whatsapp_icon, label: "WhatsApp", href: "#" },
];

const accountLinks = [
    { to: "/profile", label: "My Profile" },
    { to: "/my-orders", label: "My Orders" },
    { to: "/wishlist", label: "My Wishlist" },
    { to: "/cart", label: "Cart" },
];

const helpLinks = [
    { to: "/info/about", label: "About us" },
    { to: "/info/contact", label: "Contact us" },
    { to: "/info/shipping", label: "Shipping policy" },
    { to: "/info/returns", label: "Returns & refunds" },
    { to: "/info/privacy", label: "Privacy policy" },
    { to: "/info/terms", label: "Terms & conditions" },
];

export default function Footer() {
    const { categories } = useCategories();

    const ref = useRef(null);
    const [shown, setShown] = useState(false);

    // start the animation when the footer scrolls into view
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
            { threshold: 0.12 }
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);

    return (
        <footer ref={ref} className={`footer ${shown ? "footer-in" : ""}`}>
            <span className="footer-topline" aria-hidden="true" />

            <div className="footer-inner container">
                {/* brand */}
                <div className="footer-brand footer-anim" style={{ "--d": 0 }}>
                    <Link to="/" className="footer-logo">
                        <svg viewBox="0 0 32 36" width="30" height="34" aria-hidden="true">
                            <path d="M4 10h24l-2 22a3 3 0 0 1-3 2.7H9a3 3 0 0 1-3-2.7L4 10z" fill="#fff" />
                            <path d="M11 13V9a5 5 0 0 1 10 0v4" fill="none" stroke="#fff"
                                strokeWidth="2.5" strokeLinecap="round" />
                            <text x="16" y="29" textAnchor="middle" fontSize="20" fontWeight="800"
                                style={{ fill: "var(--dark)" }} fontFamily="Inter, sans-serif">S</text>
                        </svg>
                        <span>Shopify</span>
                    </Link>
                    <p>Simple, well-made essentials for men, women and kids.</p>

                    <div className="footer-social-icon">
                        {socials.map((s, i) => (
                            <a key={s.label} href={s.href} className="footer-icon-container footer-anim"
                                style={{ "--d": 3 + i * 0.5 }}
                                aria-label={s.label} target="_blank" rel="noreferrer">
                                <img src={s.icon} alt="" />
                            </a>
                        ))}
                    </div>
                </div>

                {/* shop */}
                <nav className="footer-col footer-anim" style={{ "--d": 1 }} aria-label="Shop">
                    <h3>Shop</h3>
                    <ul>
                        {categories.map((c) => (
                            <li key={c.slug}>
                                <Link to={`/category/${c.slug}`}>{c.name}</Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* account */}
                <nav className="footer-col footer-anim" style={{ "--d": 2 }} aria-label="Account">
                    <h3>Account</h3>
                    <ul>
                        {accountLinks.map((l) => (
                            <li key={l.to}><Link to={l.to}>{l.label}</Link></li>
                        ))}
                    </ul>
                </nav>

                {/* help */}
                <nav className="footer-col footer-anim" style={{ "--d": 3 }} aria-label="Help">
                    <h3>Help</h3>
                    <ul>
                        {helpLinks.map((l) => (
                            <li key={l.to}><Link to={l.to}>{l.label}</Link></li>
                        ))}
                    </ul>
                </nav>
            </div>

            <div className="footer-copyright footer-anim" style={{ "--d": 5 }}>
                <p>Copyright © {new Date().getFullYear()} Shopify. All rights reserved.</p>
            </div>
        </footer>
    )
}