
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API_URL from "../utils/api";
import toast from "react-hot-toast";
import "../style/Login.css";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) return toast.error("Please enter your name");
    if (!cleanEmail) return toast.error("Please enter your email");

    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return toast.error("Enter a valid email address");
    }

    if (!password) return toast.error("Please enter your password");

    if (password.length < 6) {
      return toast.error("Password must be at least 6 characters");
    }

    if (!agreed) {
      return toast.error("Please accept the terms and privacy policy");
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Signup failed");
        return;
      }

      toast.success(data.message || "Account created successfully!");

      setName("");
      setEmail("");
      setPassword("");
      setAgreed(false);

      navigate("/verify", {
        state: { email: cleanEmail },
      });
    } catch (error) {
      console.error("Signup error:", error);
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login signup-page">
      <div className="signup-glow" />

      <form
        className="login-container signup-container"
        onSubmit={handleSignup}
        noValidate
      >
        <div className="signup-logo">✦</div>

        <span className="signup-badge">
          CREATE YOUR ACCOUNT
        </span>

        <h1>Create Account</h1>

        <p className="login-subtitle">
          Join us and discover your perfect style.
        </p>

        <div className="login-fields">
          <div className="signup-field">
            <label htmlFor="signup-name">Your Name</label>
            <input
              id="signup-name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </div>

          <div className="signup-field">
            <label htmlFor="signup-email">Email Address</label>
            <input
              id="signup-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="signup-field">
            <label htmlFor="signup-password">Password</label>

            <div className="password-field">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
        </div>

        <label className="login-agree">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />

          <span>
            I agree to the terms of use and privacy policy.
          </span>
        </label>

        <button
          type="submit"
          className="btn btn-primary login-submit"
          disabled={loading}
        >
          <span>
            {loading ? "Creating account..." : "Create Account"}
          </span>
          {!loading && <span>→</span>}
        </button>

        <p className="login-login">
          Already have an account?{" "}
          <Link to="/login">Log in</Link>
        </p>

        <div className="signup-security">
          <span>🔒</span>
          Your information is securely protected
        </div>
      </form>
    </div>
  );
}
