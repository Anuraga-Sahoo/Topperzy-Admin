"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email || !password) {
      setError("Please fill in all fields.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.ok ? await res.json() : null;

      if (res.ok && data?.success) {
        // Redirect to dashboard
        router.push("/");
        router.refresh();
      } else {
        const errorData = !data ? await res.json() : data;
        setError(errorData?.error || "Invalid email or password.");
      }
    } catch (err) {
      console.error("Login request error:", err);
      setError("Failed to connect to authentication server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      {/* Decorative Orbs */}
      <div className="bg-orb orb-primary" />
      <div className="bg-orb orb-secondary" />

      <div className="login-card-container">
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo">T</div>
            <h2 className="login-title">Topperzy Admin</h2>
            <p className="login-subtitle">Sign in to manage the student directory</p>
          </div>

          {error && (
            <div className="alert alert-danger" id="login-error-alert">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} id="login-form">
            <div className="login-input-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                className="login-input-field"
                placeholder="e.g. admin@topperzy.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="login-input-group" style={{ marginBottom: "30px" }}>
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                className="login-input-field"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="btn-login"
              id="login-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="spinner" />
                  <span>Verifying credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </>
              )}
            </button>
          </form>

          <div className="login-footer">
            <p>Demo Account: <strong>admin@topperzy.com</strong></p>
            <p>Password: <strong>Admin123!</strong></p>
          </div>
        </div>
      </div>
    </div>
  );
}
