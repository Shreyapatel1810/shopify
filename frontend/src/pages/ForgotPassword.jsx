import React, { useState } from 'react'
import '../style/Login.css'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import API_URL from '../utils/api'

const post = async (path, body) => {
  const res = await fetch(`${API_URL}/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  return { ok: res.ok && data.success !== false, data }
}

export default function ForgotPassword() {
  const navigate = useNavigate()

  const [step, setStep] = useState(1) // 1 = email, 2 = code, 3 = new password
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const cleanEmail = email.trim().toLowerCase()

  const sendCode = async (e) => {
    e?.preventDefault()
    if (!cleanEmail) return toast.error("Please enter your email")
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return toast.error("Enter a valid email address")

    setLoading(true)
    try {
      const { ok, data } = await post("forgot-password", { email: cleanEmail })
      if (!ok) return toast.error(data.message || "Something went wrong")
      toast.success("If the email is registered, a code has been sent")
      setCode("")
      setStep(2)
    } catch {
      toast.error("Server connection failed")
    } finally {
      setLoading(false)
    }
  }

  const verifyCode = async (e) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(code)) return toast.error("Enter the 6-digit code")

    setLoading(true)
    try {
      const { ok, data } = await post("verify-reset-code", { email: cleanEmail, code })
      if (!ok) return toast.error(data.message || "Wrong code")
      toast.success("Code verified")
      setStep(3)
    } catch {
      toast.error("Server connection failed")
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async (e) => {
    e.preventDefault()
    if (password.length < 6) return toast.error("Password must be at least 6 characters")
    if (password !== confirm) return toast.error("Passwords do not match")

    setLoading(true)
    try {
      const { ok, data } = await post("reset-password", { email: cleanEmail, code, password })
      if (!ok) {
        toast.error(data.message || "Could not reset password")
        // code expired or used up: start over
        if (/expired|invalid|too many/i.test(data.message || "")) setStep(1)
        return
      }
      toast.success(data.message || "Password updated")
      navigate("/login", { replace: true })
    } catch {
      toast.error("Server connection failed")
    } finally {
      setLoading(false)
    }
  }

  const linkBtn = {
    background: "none",
    border: 0,
    color: "var(--brand)",
    fontWeight: 600,
    cursor: "pointer",
  }

  return (
    <div className="login">
      <form
        className="login-container"
        onSubmit={step === 1 ? sendCode : step === 2 ? verifyCode : resetPassword}
        noValidate
      >
        <h1>Forgot password</h1>

        {/* ---------- step 1: email ---------- */}
        {step === 1 && (
          <>
            <p className="login-subtitle">
              Enter your email and we will send you a 6-digit code.
            </p>

            <div className="login-fields">
              <div className="login-field">
                <label>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  aria-label="Email"
                  autoComplete="email"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary login-submit" disabled={loading}>
              {loading ? "Sending..." : "Send code"}
              {!loading && <span>→</span>}
            </button>
          </>
        )}

        {/* ---------- step 2: code ---------- */}
        {step === 2 && (
          <>
            <p className="login-subtitle">
              We sent a 6-digit code to <strong>{cleanEmail}</strong>. It is valid for 10 minutes.
            </p>

            <div className="login-fields">
              <div className="login-field">
                <label>6-digit code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  aria-label="Reset code"
                  autoComplete="one-time-code"
                  autoFocus
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary login-submit" disabled={loading}>
              {loading ? "Checking..." : "Verify code"}
              {!loading && <span>→</span>}
            </button>

            <p className="login-login">
              Didn't get it?{" "}
              <button type="button" onClick={sendCode} disabled={loading} style={linkBtn}>
                Resend code
              </button>
              {" · "}
              <button type="button" onClick={() => setStep(1)} style={linkBtn}>
                Change email
              </button>
            </p>
          </>
        )}

        {/* ---------- step 3: new password ---------- */}
        {step === 3 && (
          <>
            <p className="login-subtitle">Code verified. Choose a new password.</p>

            <div className="login-fields">
              <div className="login-field">
                <label>New password</label>
                <div className="password-field">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    aria-label="New password"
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
                <label>Confirm password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Confirm new password"
                  aria-label="Confirm password"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary login-submit" disabled={loading}>
              {loading ? "Saving..." : "Update password"}
              {!loading && <span>→</span>}
            </button>
          </>
        )}

        <p className="login-login">
          <Link to="/login">Back to login</Link>
        </p>
      </form>
    </div>
  )
}