import React, { useContext, useState } from 'react'
import '../style/Login.css'
import { Link, useNavigate } from 'react-router-dom';
import { ShopContext } from '../context/ShopContext';
import API_URL from '../utils/api';
import toast from 'react-hot-toast';

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword,setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [sending, setSending] = useState(false);
  const { loginUser } = useContext(ShopContext);

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setNeedsVerify(false);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return toast.error("Please enter your email");
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return toast.error("Enter a valid email address");
    if (!password) return toast.error("Please enter your password");
    if (password.length < 6) return toast.error("Password must be at least 6 characters");

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        if (data.needsVerification) setNeedsVerify(true);
        toast.error(data.message || "Login failed");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("currentUser", JSON.stringify(data.user));
      localStorage.setItem("isLoggedIn", "true");

      loginUser(data.user);

      toast.success("Login successful!");
      navigate("/");
    } catch (error) {
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  const goVerify = async () => {
    const cleanEmail = email.trim().toLowerCase();
    setSending(true);
    try {
      await fetch(`${API_URL}/auth/resend-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      toast.success("A new code has been sent");
      navigate("/verify", { state: { email: cleanEmail } });
    } catch {
      toast.error("Server connection failed");
    } finally {
      setSending(false);
    }
  };

  
return (
  <div className="login">
    <form
      className="login-container"
      onSubmit={handleLogin}
      noValidate
    >
      <h1>Welcome back</h1>

      <p className="login-subtitle">
        Log in to continue shopping.
      </p>

      <div className="login-fields">
        <div className="login-field">
          <label>Email Address</label>

          <input
            onChange={(e) => setEmail(e.target.value)}
            value={email}
            type="email"
            placeholder="Enter your email"
            aria-label="Email"
          />
        </div>

        <div className="login-field">
          <label>Password</label>

          <div className="password-field">
            <input
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              aria-label="Password"
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <p className="login-forgot">
  <Link to="/forgot-password">Forgot password?</Link>
</p>
        </div>
      </div>

      {needsVerify && (
        <p className="login-verify-message">
          Your email is not verified yet.{" "}
          <button
            type="button"
            onClick={goVerify}
            disabled={sending}
          >
            {sending
              ? "Sending..."
              : "Enter verification code"}
          </button>
        </p>
      )}

      <button
        type="submit"
        className="btn btn-primary login-submit"
        disabled={loading}
      >
        {loading ? "Logging in..." : "Log in"}
        {!loading && <span>→</span>}
      </button>

      <p className="login-login">
        New here?{" "}
        <Link to="/signup">Create an account</Link>
      </p>
    </form>
  </div>
);

}