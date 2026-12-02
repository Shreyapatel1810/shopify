import { useContext, useState } from 'react'
import '../style/Profile.css'
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShopContext } from '../context/ShopContext';
import { getThumb } from '../utils/imageUtils';
import { parseCartKey } from '../utils/cartKey';
import { getPrice } from '../utils/pricing';
import toast from 'react-hot-toast';

export default function Profile() {
  const {
    currentUser,
    updateProfile,
    changePassword,
    logout,
    all_product = [],
    cartItem = {},
    getTotalCartItems,
    getTotalCartAmount
  } = useContext(ShopContext);

  const [name, setName] = useState(currentUser?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const navigate = useNavigate();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const initials = currentUser.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const cartLines = Object.keys(cartItem)
    .filter((k) => cartItem[k] > 0)
    .map((k) => {
      const { productId, size } = parseCartKey(k);
      const product = all_product.find((p) => p._id === productId);
      return product ? { key: k, product, size, qty: cartItem[k] } : null;
    })
    .filter(Boolean);

  const handleProfileSave = async (e) => {
    e.preventDefault();

    const trimmed = name.trim();
    if (!trimmed) return toast.error("Please enter your name");

    const ok = await updateProfile(trimmed);
    if (ok) toast.success("Profile updated");
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (!currentPassword) return toast.error("Please enter your current password");
    if (!newPassword) return toast.error("Please enter a new password");
    if (newPassword.length < 6) return toast.error("New password must be at least 6 characters");
    if (newPassword !== confirmPassword) return toast.error("New passwords don't match");

    const ok = await changePassword(currentPassword, newPassword);
    if (!ok) return;

    toast.success("Password changed");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleLogout = () => {
    logout();
    toast.success("Logged out");
    navigate("/login");
  };

  return (
    <div className='profile'>
      <div className="profile-inner container">

        <section className="profile-card profile-header">
          <div className="profile-avatar" aria-hidden="true">{initials}</div>
          <div className="profile-identity">
            <h1>{currentUser.name}</h1>
            <p>{currentUser.email}</p>
          </div>
          <button type="button" className="btn btn-outline profile-logout" onClick={handleLogout}>
            Logout
          </button>
        </section>

        <div className="profile-grid">

          <form className="profile-card" onSubmit={handleProfileSave} noValidate>
            <h2>Account details</h2>
            <div className="profile-fields">
              <label>
                <span>Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                <span>Email</span>
                <input type="email" value={currentUser.email} disabled />
              </label>
            </div>
            <button type="submit" className="btn btn-primary profile-submit">Save changes</button>
          </form>

          <form className="profile-card" onSubmit={handlePasswordChange} noValidate>
            <h2>Change password</h2>
            <div className="profile-fields">
              <label>
                <span>Current password</span>
                <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              </label>
              <label>
                <span>New password</span>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </label>
              <label>
                <span>Confirm new password</span>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </label>
            </div>
            <button type="submit" className="btn btn-primary profile-submit">Update password</button>
          </form>

        </div>

        <section className="profile-card">
          <div className="profile-cart-head">
            <h2>Your cart</h2>
            <p>{getTotalCartItems()} items · ₹{getTotalCartAmount().toFixed(2)}</p>
          </div>

          {cartLines.length === 0 ? (
            <div className="profile-cart-empty">
              <p>Your cart is empty.</p>
              <Link to="/" className="btn btn-primary">Start shopping</Link>
            </div>
          ) : (
            <>
              <ul className="profile-cart-list">
                {cartLines.map(({ key, product: e, size, qty }) => (
                  <li key={key}>
                    <img src={getThumb(e)} alt="" />
                    <span className="profile-cart-name">
                      {e.name}
                      <small>Size {size}</small>
                    </span>
                    <span className="profile-cart-qty">×{qty}</span>
                    <span className="profile-cart-price">₹{(getPrice(e, size) * qty).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <Link to="/cart" className="btn btn-outline profile-cart-link">Go to cart</Link>
            </>
          )}
        </section>

      </div>
    </div>
  )
}