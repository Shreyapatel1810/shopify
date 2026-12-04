
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import API_URL from "../utils/api";
import toast from "react-hot-toast";
import "../style/Login.css";

export default function VerifyCode() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || "");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      return toast.error("Please enter your email");
    }

    if (!/^\d{6}$/.test(code)) {
      return toast.error("Enter the 6-digit code");
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/verify-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: cleanEmail,
          code,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.message || "Verification failed");
        return;
      }

      toast.success(data.message || "Email verified successfully!");

      navigate("/login");
    } catch (error) {
      console.error("Email verification error:", error);
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      return toast.error("Please enter your email");
    }

    if (cooldown > 0 || resending) return;

    setResending(true);

    try {
      const response = await fetch(
        `${API_URL}/auth/resend-verification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: cleanEmail,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.message || "Could not send verification code");
        return;
      }

      toast.success(data.message || "Verification code sent");

      setCode("");
      setCooldown(60);
    } catch (error) {
      console.error("Resend verification error:", error);
      toast.error("Server connection failed");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="login verify-page">
      <div className="signup-glow" />

      <form
        className="login-container verify-container"
        onSubmit={handleVerify}
        noValidate
      >
        <div className="signup-logo">✦</div>

        <span className="signup-badge">
          EMAIL CONFIRMATION
        </span>

        <h1>Verify your email</h1>

        <p className="login-subtitle">
          We've sent a verification code to{" "}
          {email ? (
            <strong className="verify-email">{email}</strong>
          ) : (
            "your email address"
          )}
          . Please enter it below to activate your account.
        </p>

        <div className="login-fields">
          {!location.state?.email && (
            <div className="signup-field">
              <label htmlFor="verify-email">Email Address</label>

              <input
                id="verify-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
          )}

          <div className="signup-field">
            <label htmlFor="verify-code">Verification Code</label>

            <input
              id="verify-code"
              className="verify-code-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              autoFocus
            />

            <span className="verify-hint">
              Your verification code expires in 10 minutes.
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary login-submit"
          disabled={loading}
        >
          <span>{loading ? "Verifying..." : "Verify Email"}</span>
          {!loading && <span>→</span>}
        </button>

        <div className="verify-resend">
          <span>Didn't receive the code?</span>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending || cooldown > 0}
          >
            {resending
              ? "Sending..."
              : cooldown > 0
              ? `Resend in ${cooldown}s`
              : "Resend Code"}
          </button>
        </div>

        <p className="login-login">
          <Link to="/login">← Back to login</Link>
        </p>

        <div className="signup-security">
          🔒 Your information is securely protected
        </div>
      </form>
    </div>
  );
}
