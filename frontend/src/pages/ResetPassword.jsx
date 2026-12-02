import React, { useState } from 'react'
import '../style/Login.css'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import API_URL from '../utils/api'

export default function ResetPassword() {
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState(location.state?.email || "")
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    const cleanEmail = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return toast.error("Enter a valid email address")
    if (!/^\d{6}$/.test(code)) return toast.error("Enter the 6-digit code")
    if (password.length < 6) return toast.error("Password must be at least 6 characters")
    if (password !== confirm) return toast.error("Passwords do not match")

    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, code, password }),
      })
      const data = await res.json()

      if (!res.ok || data.success === false) {
        toast.error(data.message || "Could not reset password")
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

  const resend = async () => {
    const cleanEmail = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return toast.error("Enter a valid email address")

    setResending(true)
    try {
      await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      })
      toast.success("A new code has been sent")
    } catch {
      toast.error("Server connection failed")
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="login">
      <form className="login-container" onSubmit={handleSubmit} noValidate>
        <h1>Reset password</h1>
        <p className="login-subtitle">
          Enter the 6-digit code we emailed you and choose a new password.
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
            />
          </div>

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

        <p className="login-login">
          Didn't get it?{" "}
          <button
            type="button"
            onClick={resend}
            disabled={resending}
            style={{ background: "none", border: 0, color: "var(--brand)", fontWeight: 600, cursor: "pointer" }}
          >
            {resending ? "Sending..." : "Resend code"}
          </button>
        </p>
        <p className="login-login">
          <Link to="/login">Back to login</Link>
        </p>
      </form>
    </div>
  )
}