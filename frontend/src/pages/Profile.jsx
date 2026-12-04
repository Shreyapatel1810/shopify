
import { useContext, useState } from "react";
import "../style/Profile.css";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ShopContext } from "../context/ShopContext";
import { getThumb } from "../utils/imageUtils";
import { parseCartKey } from "../utils/cartKey";
import { getPrice } from "../utils/pricing";
import toast from "react-hot-toast";

export default function Profile() {
  const {
    currentUser,
    updateProfile,
    changePassword,
    logout,
    all_product = [],
    cartItem = {},
    getTotalCartItems,
    getTotalCartAmount,
  } = useContext(ShopContext);

  const [name, setName] = useState(currentUser?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const navigate = useNavigate();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const initials = (currentUser.name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const cartLines = Object.keys(cartItem)
    .filter((key) => cartItem[key] > 0)
    .map((key) => {
      const { productId, size } = parseCartKey(key);
      const product = all_product.find((p) => p._id === productId);

      return product
        ? { key, product, size, qty: cartItem[key] }
        : null;
    })
    .filter(Boolean);

  const handleProfileSave = async (e) => {
    e.preventDefault();

    const trimmed = name.trim();

    if (!trimmed) {
      return toast.error("Please enter your name");
    }

    try {
      setSavingProfile(true);
      const ok = await updateProfile(trimmed);

      if (ok) {
        toast.success("Profile updated successfully");
      }
    } catch {
      toast.error("Unable to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (!currentPassword) {
      return toast.error("Please enter your current password");
    }

    if (!newPassword) {
      return toast.error("Please enter a new password");
    }

    if (newPassword.length < 6) {
      return toast.error("New password must be at least 6 characters");
    }

    if (newPassword !== confirmPassword) {
      return toast.error("New passwords don't match");
    }

    try {
      setSavingPassword(true);
      const ok = await changePassword(currentPassword, newPassword);

      if (!ok) return;

      toast.success("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      toast.error("Unable to change password");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  return (
    <main className="profile">
      <div className="profile-inner container">

        {/* Page heading */}
        <div className="profile-page-heading">
          <span>YOUR ACCOUNT</span>
          <h1>My Profile</h1>
          <p>Manage your personal information and account settings.</p>
        </div>

        {/* Profile header */}
        <section className="profile-card profile-header">
          <div className="profile-avatar" aria-hidden="true">
            {initials}
          </div>

          <div className="profile-identity">
            <span className="profile-welcome">WELCOME BACK</span>
            <h2>{currentUser.name}</h2>
            <p>{currentUser.email}</p>
          </div>

          <button
            type="button"
            className="profile-logout"
            onClick={handleLogout}
          >
            <span>↗</span> Logout
          </button>
        </section>

        {/* Account forms */}
        <div className="profile-grid">

          <form
            className="profile-card profile-form"
            onSubmit={handleProfileSave}
            noValidate
          >
            <div className="profile-card-heading">
              <span className="profile-card-icon">01</span>
              <div>
                <h2>Account details</h2>
                <p>Update your personal information.</p>
              </div>
            </div>

            <div className="profile-fields">
              <label>
                <span>Full name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  autoComplete="name"
                />
              </label>

              <label>
                <span>Email address</span>
                <input
                  type="email"
                  value={currentUser.email || ""}
                  disabled
                  autoComplete="email"
                />
                <small>Your email address cannot be changed here.</small>
              </label>
            </div>

            <button
              type="submit"
              className="profile-submit"
              disabled={savingProfile}
            >
              {savingProfile ? "Saving..." : "Save changes"}
              <span>→</span>
            </button>
          </form>

          <form
            className="profile-card profile-form"
            onSubmit={handlePasswordChange}
            noValidate
          >
            <div className="profile-card-heading">
              <span className="profile-card-icon">02</span>
              <div>
                <h2>Security</h2>
                <p>Keep your account protected.</p>
              </div>
            </div>

            <div className="profile-fields">
              <label>
                <span>Current password</span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                />
              </label>

              <label>
                <span>New password</span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
                />
              </label>

              <label>
                <span>Confirm new password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                />
              </label>
            </div>

            <button
              type="submit"
              className="profile-submit"
              disabled={savingPassword}
            >
              {savingPassword ? "Updating..." : "Update password"}
              <span>→</span>
            </button>
          </form>
        </div>

        {/* Cart summary */}
        <section className="profile-card profile-cart">
          <div className="profile-cart-head">
            <div className="profile-card-heading">
              <span className="profile-card-icon">03</span>
              <div>
                <h2>Your shopping cart</h2>
                <p>A quick look at the items you've selected.</p>
              </div>
            </div>

            <div className="profile-cart-total">
              <span>{getTotalCartItems()} ITEMS</span>
              <strong>
                ₹{Number(getTotalCartAmount() || 0).toFixed(2)}
              </strong>
            </div>
          </div>

          {cartLines.length === 0 ? (
            <div className="profile-cart-empty">
              <div className="profile-empty-icon">♡</div>
              <h3>Your cart is waiting</h3>
              <p>You haven't added anything to your shopping cart yet.</p>
              <Link to="/" className="profile-shop-link">
                Explore collection <span>→</span>
              </Link>
            </div>
          ) : (
            <>
              <ul className="profile-cart-list">
                {cartLines.map(({ key, product, size, qty }) => (
                  <li key={key}>
                    <img
                      src={getThumb(product)}
                      alt={product.name}
                    />

                    <div className="profile-cart-name">
                      <strong>{product.name}</strong>
                      <small>Size: {size || "Standard"}</small>
                    </div>

                    <span className="profile-cart-qty">
                      Qty: {qty}
                    </span>

                    <strong className="profile-cart-price">
                      ₹{(getPrice(product, size) * qty).toFixed(2)}
                    </strong>
                  </li>
                ))}
              </ul>

              <div className="profile-cart-footer">
                <span>
                  {getTotalCartItems()} items in your cart
                </span>
                <Link to="/cart" className="profile-cart-link">
                  View cart <span>→</span>
                </Link>
              </div>
            </>
          )}
        </section>

        {/* Account shortcuts */}
        <section className="profile-shortcuts">
          <Link to="/my-orders">
            <span>My orders</span>
            <span>→</span>
          </Link>

          <Link to="/my-addresses">
            <span>Saved addresses</span>
            <span>→</span>
          </Link>
        </section>

      </div>
    </main>
  );
}
