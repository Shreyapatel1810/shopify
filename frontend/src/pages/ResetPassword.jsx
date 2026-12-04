
import React, { useState } from "react";
import "../style/Login.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API_URL from "../utils/api";

export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const cleanEmail = email.trim().toLowerCase();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!/^\S+@\S+\.\S+$/.test(cleanEmail))
      return toast.error("Enter a valid email address");

    if (!/^\d{6}$/.test(code))
      return toast.error("Enter the 6-digit code");

    if (password.length < 6)
      return toast.error("Password must be at least 6 characters");

    if (password !== confirm)
      return toast.error("Passwords do not match");

    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          code,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.success === false) {
        toast.error(data.message || "Could not reset password");
        return;
      }

      toast.success(data.message || "Password updated successfully");
      navigate("/login", { replace: true });
    } catch {
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail))
      return toast.error("Enter a valid email address");

    setResending(true);

    try {
      const res = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await res.json();

      if (!res.ok || data.success === false) {
        toast.error(data.message || "Could not resend code");
        return;
      }

      setCode("");
      toast.success("If the email is registered, a new code has been sent");
    } catch {
      toast.error("Server connection failed");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="login forgot-page">
      <form
        className="login-container forgot-container reset-container"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="forgot-icon">
          <span>✦</span>
        </div>

        <span className="forgot-badge">ACCOUNT SECURITY</span>

        <h1>Reset password</h1>

        <p className="login-subtitle">
          Enter your verification code and create a new password
          to securely access your account.
        </p>

        <div className="forgot-progress">
          <div className="forgot-progress-step active" />
          <div className="forgot-progress-step active" />
          <div className="forgot-progress-step active" />
        </div>

        <div className="login-fields">
          <div className="login-field">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
            />
          </div>

          <div className="login-field">
            <label>6-digit verification code</label>
            <input
              className="forgot-code-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, ""))
              }
              placeholder="000000"
              autoComplete="one-time-code"
            />
            <small className="forgot-note">
              Enter the code sent to your email.
            </small>
          </div>

          <div className="login-field">
            <label>New Password</label>

            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="login-field">
            <label>Confirm Password</label>
            <input
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm new password"
              autoComplete="new-password"
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary login-submit"
          disabled={loading || resending}
        >
          {loading ? "Updating..." : "Update password"}
          {!loading && <span>→</span>}
        </button>

        <p className="forgot-actions">
          Didn't receive the code?{" "}
          <button
            type="button"
            onClick={resend}
            disabled={resending || loading}
          >
            {resending ? "Sending..." : "Resend code"}
          </button>
        </p>

        <p className="login-login">
          <Link to="/login">← Back to login</Link>
        </p>

        <p className="forgot-footer">
          Your account security matters to us.
        </p>
      </form>
    </div>
  );
}
