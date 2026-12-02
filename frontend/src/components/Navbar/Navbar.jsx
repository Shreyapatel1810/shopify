import { useContext, useState, useEffect } from 'react'
import './Navbar.css'
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShopContext } from '../../context/ShopContext';
import useCategories from '../../utils/useCategories';
import toast from 'react-hot-toast';
import API_URL from '../../utils/api';
import { getThumb } from '../../utils/imageUtils';

const CartIcon = () => (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
            d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.1L20 8H6.2"
            fill="none" stroke="currentColor" strokeWidth="1.8"
            strokeLinecap="round" strokeLinejoin="round"
        />
        <circle cx="9.5" cy="19.5" r="1.4" fill="currentColor" />
        <circle cx="17" cy="19.5" r="1.4" fill="currentColor" />
    </svg>
);

const HeartIcon = () => (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
            d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2 0 3.5 1.1 4.3 2.4h2.6c.8-1.3 2.3-2.4 4.3-2.4 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z"
            fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
        />
    </svg>
);

const SearchIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M21 21l-4.3-4.3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

function Navbar() {
    const [accountOpen, setAccountOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [sugg, setSugg] = useState([]);
const [showSugg, setShowSugg] = useState(false);

useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setSugg([]); return; }

    const ctrl = new AbortController();
    const t = setTimeout(async () => {
        try {
            const r = await fetch(
                `${API_URL}/products?search=${encodeURIComponent(q)}&page=1&limit=6`,
                { signal: ctrl.signal }
            );
            const d = await r.json();
            if (d.success) setSugg(d.products);
        } catch {}
    }, 250);

    return () => { clearTimeout(t); ctrl.abort(); };
}, [query]);

    const { getTotalCartItems, logout, currentUser, wishlistIds } = useContext(ShopContext);
    const { categories } = useCategories();

    const cartCount = getTotalCartItems();
    const navigate = useNavigate();
    const isLoggedIn = Boolean(currentUser);

    const links = categories.map((c) => ({
        to: `/category/${c.slug}`,
        label: c.name,
    }));

    const accountLinks = [
        { to: "/profile", label: "My Profile" },
        { to: "/address", label: "My Addresses" },
        { to: "/my-orders", label: "My Orders" },
        { to: "/wishlist", label: "My Wishlist", badge: wishlistIds.length },
        { to: "/cart", label: "Cart", badge: cartCount },
    ];

    const closeAll = () => setAccountOpen(false);

    const handleLogout = () => {
        logout();
        toast.success("Logged out");
        closeAll();
        navigate("/login");
    };

    const handleSearch = (e) => {
        e.preventDefault();
        const q = query.trim();
        navigate(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
        closeAll();
    };

    useEffect(() => {
        if (!accountOpen) return;
        const onKey = (e) => e.key === "Escape" && setAccountOpen(false);
        document.addEventListener("keydown", onKey);
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = "";
        };
    }, [accountOpen]);

    return (
        <header className="navbar">
            <div className="nav-announce">
                <span>🚚 Free shipping on every order</span>
                <span className="nav-announce-sep">·</span>
                <span>💵 Cash on delivery available</span>
            </div>

            {/* main row */}
            <div className="navbar-inner container">
                <Link to="/" className="nav-logo" onClick={closeAll}>
                    <svg className="nav-logo-mark" viewBox="0 0 32 36" aria-hidden="true">
                        <path d="M4 10h24l-2 22a3 3 0 0 1-3 2.7H9a3 3 0 0 1-3-2.7L4 10z" fill="currentColor" />
                        <path
                            d="M11 13V9a5 5 0 0 1 10 0v4"
                            fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                        />
                        <text
                            x="16" y="29" textAnchor="middle" fontSize="20" fontWeight="800"
                            fill="#fff" fontFamily="Inter, sans-serif"
                        >
                            S
                        </text>
                    </svg>
                    <p>Shopify</p>
                </Link>

               <form className="nav-search" onSubmit={handleSearch} role="search">
    <input
        type="search"
        placeholder="Search for products, categories..."
        aria-label="Search products"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setShowSugg(true); }}
        onFocus={() => setShowSugg(true)}
        onBlur={() => setTimeout(() => setShowSugg(false), 150)}
        autoComplete="off"
    />
    <button type="submit" aria-label="Search">
        <SearchIcon />
    </button>

    {showSugg && query.trim().length >= 2 && (
        <div className="nav-sugg">
            {sugg.length === 0 ? (
                <p className="nav-sugg-empty">No products found</p>
            ) : (
                <>
                    {sugg.map((p) => (
                        <Link
                            key={p._id}
                            to={`/product/${p._id}`}
                            onClick={() => { setShowSugg(false); setQuery(""); }}
                        >
                            <img src={getThumb(p)} alt="" />
                            <span>{p.name}</span>
                            <b>₹{Number(p.price).toFixed(0)}</b>
                        </Link>
                    ))}
                    <button
                        type="submit"
                        className="nav-sugg-all"
                        onMouseDown={(e) => e.preventDefault()}
                    >
                        See all results for "{query.trim()}"
                    </button>
                </>
            )}
        </div>
    )}
</form>

                <div className="nav-login-cart">
                    {!isLoggedIn && (
                        <Link to="/login" className="nav-login-btn" onClick={closeAll}>
                            Login
                        </Link>
                    )}

                    <Link
                        to="/wishlist"
                        className="nav-action"
                        aria-label={`Wishlist, ${wishlistIds.length} items`}
                        onClick={closeAll}
                    >
                        <span className="nav-action-icon">
                            <HeartIcon />
                            {wishlistIds.length > 0 && (
                                <span className="nav-cart-count">{wishlistIds.length}</span>
                            )}
                        </span>
                        <span className="nav-action-label">Wishlist</span>
                    </Link>

                    <Link
                        to="/cart"
                        className="nav-action"
                        aria-label={`Cart, ${cartCount} items`}
                        onClick={closeAll}
                    >
                        <span className="nav-action-icon">
                            <CartIcon />
                            {cartCount > 0 && (
                                <span className="nav-cart-count">{cartCount}</span>
                            )}
                        </span>
                        <span className="nav-action-label">Cart</span>
                    </Link>

                    {isLoggedIn && (
                        <button
                            type="button"
                            className="nav-profile"
                            aria-label="Open account menu"
                            aria-expanded={accountOpen}
                            title={currentUser.name}
                            onClick={() => setAccountOpen(true)}
                        >
                            {currentUser.name.trim().charAt(0).toUpperCase()}
                        </button>
                    )}
                </div>
            </div>

            {/* category row */}
            <nav className="nav-categories" aria-label="Categories">
                <div className="nav-categories-inner container">
                    {/* <NavLink to="/shop" end className={({ isActive }) => (isActive ? "active" : "")} onClick={closeAll}>
                        All products
                    </NavLink> */}

                    {links.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            end
                            className={({ isActive }) => (isActive ? "active" : "")}
                            onClick={closeAll}
                        >
                            {link.label}
                        </NavLink>
                    ))}

                    <Link to="/shop?collection=new&sort=newest" className="nav-new" onClick={closeAll}>
                        New arrivals
                    </Link>
                </div>
            </nav>

            <div
                className={`account-overlay ${accountOpen ? "open" : ""}`}
                onClick={() => setAccountOpen(false)}
            />

            {isLoggedIn && (
                <aside
                    className={`account-drawer ${accountOpen ? "open" : ""}`}
                    aria-hidden={!accountOpen}
                >
                    <div className="account-drawer-header">
                        <div className="account-avatar">
                            {currentUser.name.trim().charAt(0).toUpperCase()}
                        </div>
                        <div className="account-info">
                            <strong>{currentUser.name}</strong>
                            {currentUser.email && <span>{currentUser.email}</span>}
                        </div>
                        <button
                            type="button"
                            className="account-close"
                            aria-label="Close menu"
                            onClick={() => setAccountOpen(false)}
                        >
                            ×
                        </button>
                    </div>

                    <nav className="account-links">
                        {accountLinks.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                className={({ isActive }) => (isActive ? "active" : "")}
                                onClick={closeAll}
                            >
                                <span>{item.label}</span>
                                {item.badge > 0 && (
                                    <span className="account-badge">{item.badge}</span>
                                )}
                            </NavLink>
                        ))}
                    </nav>

                    <button type="button" className="account-logout" onClick={handleLogout}>
                        Logout
                    </button>
                </aside>
            )}
        </header>
    )
}

export default Navbar;