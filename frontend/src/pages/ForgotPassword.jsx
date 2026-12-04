
import React, { useState } from "react";
import "../style/Login.css";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API_URL from "../utils/api";

const post = async (path, body) => {
  const res = await fetch(`${API_URL}/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  return { ok: res.ok && data.success !== false, data };
};

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const cleanEmail = email.trim().toLowerCase();

  const sendCode = async (e) => {
    e?.preventDefault();

    if (!cleanEmail) return toast.error("Please enter your email");
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail))
      return toast.error("Enter a valid email address");

    setLoading(true);

    try {
      const { ok, data } = await post("forgot-password", {
        email: cleanEmail,
      });

      if (!ok) return toast.error(data.message || "Something went wrong");

      toast.success("If the email is registered, a code has been sent");
      setCode("");
      setStep(2);
    } catch {
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(code))
      return toast.error("Enter the 6-digit code");

    setLoading(true);

    try {
      const { ok, data } = await post("verify-reset-code", {
        email: cleanEmail,
        code,
      });

      if (!ok) return toast.error(data.message || "Wrong code");

      toast.success("Code verified");
      setStep(3);
    } catch {
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();

    if (password.length < 6)
      return toast.error("Password must be at least 6 characters");

    if (password !== confirm)
      return toast.error("Passwords do not match");

    setLoading(true);

    try {
      const { ok, data } = await post("reset-password", {
        email: cleanEmail,
        code,
        password,
      });

      if (!ok) {
        toast.error(data.message || "Could not reset password");

        if (/expired|invalid|too many/i.test(data.message || "")) {
          setStep(1);
          setCode("");
        }

        return;
      }

      toast.success(data.message || "Password updated");
      navigate("/login", { replace: true });
    } catch {
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  const submitHandler =
    step === 1 ? sendCode : step === 2 ? verifyCode : resetPassword;

  return (
    <div className="login forgot-page">
      <form
        className="login-container forgot-container"
        onSubmit={submitHandler}
        noValidate
      >
        <div className="forgot-icon">
          <span>✦</span>
        </div>

        <span className="forgot-badge">ACCOUNT SECURITY</span>

        <h1>
          {step === 1 && "Forgot password?"}
          {step === 2 && "Verify your email"}
          {step === 3 && "Create new password"}
        </h1>

        <p className="login-subtitle">
          {step === 1 &&
            "No worries. Enter your registered email and we'll send you a verification code."}

          {step === 2 &&
            `Enter the 6-digit verification code sent to ${cleanEmail}.`}

          {step === 3 &&
            "Your code is verified. Create a strong new password for your account."}
        </p>

        <div className="forgot-progress">
          {[1, 2, 3].map((number) => (
            <div
              key={number}
              className={`forgot-progress-step ${
                step >= number ? "active" : ""
              }`}
            />
          ))}
        </div>

        {step === 1 && (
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
          </div>
        )}

        {step === 2 && (
          <div className="login-fields">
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
                autoFocus
              />
              <small className="forgot-note">
                Your verification code is valid for 10 minutes.
              </small>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="login-fields">
            <div className="login-field">
              <label>New Password</label>
              <div className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  autoFocus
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
        )}

        <button
          type="submit"
          className="btn btn-primary login-submit"
          disabled={loading}
        >
          {loading
            ? step === 1
              ? "Sending..."
              : step === 2
              ? "Verifying..."
              : "Updating..."
            : step === 1
            ? "Send verification code"
            : step === 2
            ? "Verify code"
            : "Update password"}

          {!loading && <span>→</span>}
        </button>

        {step === 2 && (
          <p className="forgot-actions">
            Didn't receive the code?{" "}
            <button
              type="button"
              onClick={sendCode}
              disabled={loading}
            >
              Resend code
            </button>
            <span> · </span>
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setCode("");
              }}
            >
              Change email
            </button>
          </p>
        )}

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
