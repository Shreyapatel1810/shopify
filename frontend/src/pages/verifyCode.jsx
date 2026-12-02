import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom';
import API_URL from '../utils/api';
import toast from 'react-hot-toast';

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
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return toast.error("Please enter your email");
    if (!/^\d{6}$/.test(code)) return toast.error("Enter the 6-digit code");

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, code }),
      });
      const data = await response.json();

      if (!data.success) {
        toast.error(data.message || "Verification failed");
        return;
      }

      toast.success(data.message || "Email verified");
      navigate("/login");
    } catch {
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return toast.error("Please enter your email");

    setResending(true);
    try {
      const response = await fetch(`${API_URL}/auth/resend-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
        setCode("");
        setCooldown(60);
      } else {
        toast.error(data.message || "Could not send code");
      }
    } catch {
      toast.error("Server connection failed");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className='login'>
      <form className='login-container' onSubmit={handleVerify} noValidate>
        <h1>Verify your email</h1>
        <p className='login-subtitle'>
          Enter the 6-digit code we sent to {email ? <strong>{email}</strong> : "your email"}.
          It expires in 10 minutes.
        </p>

        <div className="login-fields">
          {!location.state?.email && (
            <input
              type="email"
              placeholder='Email address'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder='6-digit code'
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            autoFocus
            style={{ letterSpacing: 6, textAlign: "center", fontSize: 20 }}
          />
        </div>

        <button type="submit" className='btn btn-primary login-submit' disabled={loading}>
          {loading ? "Verifying..." : "Verify"}
        </button>

        <p className='login-login'>
          Didn't get a code?{" "}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending || cooldown > 0}
            style={{ background: "none", border: "none", color: "inherit", textDecoration: "underline", cursor: "pointer", padding: 0 }}
          >
            {resending ? "Sending..." : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
        </p>

        <p className='login-login'>
          <Link to="/login">Back to login</Link>
        </p>
      </form>
    </div>
  );
}