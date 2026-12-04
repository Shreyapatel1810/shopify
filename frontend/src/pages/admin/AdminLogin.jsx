
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { API } from "../../utils/api";
import "./AdminLogin.css";

const Icon = ({ d, size = 18 }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    aria-hidden="true"
  >
    <path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ICONS = {
  user: "M16 20v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  arrow: "M5 12h14M13 6l6 6-6 6",
  alert: "M12 8v5M12 16h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  orders: "M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2V4zM9 9h6M9 13h6",
  stock: "M4 7l8-4 8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10",
  coupon: "M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 1 0-4V4H4v4zM12 4v16",
};

const FEATURES = [
  {
    icon: ICONS.orders,
    title: "Orders and payments",
    text: "Confirm transfers and handle refunds",
  },
  {
    icon: ICONS.stock,
    title: "Stock and categories",
    text: "See what is running low",
  },
  {
    icon: ICONS.coupon,
    title: "Coupons and customers",
    text: "Run offers and track spending",
  },
];

const AdminLogin = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Redirect if admin is already logged in
  if (localStorage.getItem("adminToken")) {
    return <Navigate to="/admin" replace />;
  }

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (error) setError("");
  };

  // Handle admin login
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/auth/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Invalid username or password");
      }

      if (!data.token) {
        throw new Error("Login token was not received");
      }

      localStorage.setItem("adminToken", data.token);

      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.message || "Cannot reach the server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="al">
      {/* Left brand panel */}

      <aside className="al-side">
        <div className="al-brand">
          <span className="al-mark">S</span>
          <strong>Admin Panel</strong>
        </div>

        <div className="al-pitch">
          <h1>Everything your store needs, in one panel.</h1>

          <p>
            Track orders, confirm payments, manage stock and run
            coupons from one place.
          </p>

          <ul className="al-features">
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <span className="al-feature-icon">
                  <Icon d={feature.icon} />
                </span>

                <div>
                  <strong>{feature.title}</strong>
                  <small>{feature.text}</small>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="al-side-foot">
          <span className="al-dot" />
          Secure admin portal
        </div>
      </aside>

      {/* Login panel */}

      <main className="al-main">
        <form className="al-card" onSubmit={handleSubmit}>
          <div className="al-card-mark">
            <Icon d={ICONS.shield} size={22} />
          </div>

          <h2>Welcome back</h2>

          <p className="al-sub">
            Sign in to open your dashboard.
          </p>

          {/* Error message */}

          {error && (
            <div className="al-error" role="alert">
              <Icon d={ICONS.alert} size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Username */}

          <div className="al-field">
            <label htmlFor="admin-username">
              Username
            </label>

            <div className="al-input">
              <span className="al-input-icon">
                <Icon d={ICONS.user} />
              </span>

              <input
                id="admin-username"
                type="text"
                name="username"
                placeholder="Enter your username"
                value={form.username}
                onChange={handleChange}
                autoComplete="username"
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Password */}

          <div className="al-field">
            <label htmlFor="admin-password">
              Password
            </label>

            <div className="al-input">
              <span className="al-input-icon">
                <Icon d={ICONS.lock} />
              </span>

              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
                disabled={loading}
                className="has-toggle"
              />

              <button
                type="button"
                className="al-toggle"
                aria-pressed={showPassword}
                onClick={() =>
                  setShowPassword((prev) => !prev)
                }
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Submit */}

          <button
            type="submit"
            className="al-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in"}

            {!loading && <Icon d={ICONS.arrow} />}
          </button>

          <p className="al-foot">
            © {new Date().getFullYear()} Admin Portal
          </p>
        </form>
      </main>
    </div>
  );
};

export default AdminLogin;
