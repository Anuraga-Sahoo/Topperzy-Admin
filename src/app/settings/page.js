"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [admin, setAdmin] = useState(null);
  const [dbMode, setDbMode] = useState("");
  const [loading, setLoading] = useState(true);
  
  // Form states
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [avatar, setAvatar] = useState("");

  const [uploadingImage, setUploadingImage] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const result = await res.json();
        setAdmin(result.user);
        setDbMode(result.dbMode);
        setName(result.user.name);
        setAvatar(result.user.avatar || "");
      } else {
        setError("Failed to load settings session.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error fetching settings profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setAvatar(data.url);
        setSuccess("Avatar image uploaded!");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed to upload avatar.");
      }
    } catch (err) {
      console.error(err);
      setError("Network upload error.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setUpdating(true);

    if (!name) {
      setError("Name cannot be empty.");
      setUpdating(false);
      return;
    }

    if (password && password !== confirmPassword) {
      setError("Passwords do not match.");
      setUpdating(false);
      return;
    }

    const payload = { name, avatar };
    if (password) payload.password = password;

    try {
      const res = await fetch("/api/auth/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setSuccess("Administrator profile updated successfully!");
        setPassword("");
        setConfirmPassword("");
        // Reload global header/sidebar data by refreshing router
        window.location.reload();
      } else {
        setError(data.error || "Failed to update profile settings.");
        setUpdating(false);
      }
    } catch (err) {
      console.error(err);
      setError("Database update connection issue.");
      setUpdating(false);
    }
  };

  const handleSeedDatabase = async () => {
    const confirmMsg =
      "Are you sure you want to reset and re-seed the database?\n" +
      "WARNING: This will delete all current records and restore default Mock Test students/toppers data.";
      
    if (!confirm(confirmMsg)) return;

    setSeeding(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/seed", {
        method: "POST",
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setSuccess(data.message || "Database seeded successfully!");
        setTimeout(() => setSuccess(""), 4000);
      } else {
        setError(data.error || "Failed to seed database.");
      }
    } catch (err) {
      console.error(err);
      setError("Server connection failed during database seed.");
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", height: "400px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
        <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
        <span>Loading system config...</span>
      </div>
    );
  }

  const isDemo = dbMode && dbMode.includes("Demo");

  return (
    <div>
      {/* Alert Notifications */}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: "24px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: "24px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{error}</span>
        </div>
      )}

      <div className="dashboard-row">
        {/* Profile Settings form */}
        <div className="chart-card">
          <h3 className="card-title" style={{ marginBottom: "24px" }}>Admin Profile Details</h3>
          
          <form onSubmit={handleProfileSubmit}>
            {/* Avatar management */}
            <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "30px" }}>
              {avatar ? (
                <img src={avatar} alt="Admin Avatar" style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", border: "3px solid var(--primary)" }} />
              ) : (
                <div style={{ width: "80px", height: "80px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--primary-glow)", color: "var(--primary)", fontWeight: "bold", fontSize: "1.8rem", border: "3px solid var(--primary)" }}>
                  A
                </div>
              )}
              
              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleAvatarChange}
                  accept="image/*"
                  style={{ display: "none" }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileInputRef.current.click()}
                  disabled={uploadingImage}
                >
                  {uploadingImage ? "Uploading..." : "Change Photo"}
                </button>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "6px" }}>Processed securely via Cloudinary.</p>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="admin-name">Full Name</label>
              <input
                id="admin-name"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={updating}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="admin-email">Email Address</label>
              <input
                id="admin-email"
                type="email"
                className="form-control"
                value={admin?.email || ""}
                disabled
                style={{ opacity: "0.6", cursor: "not-allowed" }}
              />
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "4px" }}>Admin email cannot be altered.</p>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="admin-pass">New Password (optional)</label>
                <input
                  id="admin-pass"
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={updating}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="admin-pass-confirm">Confirm Password</label>
                <input
                  id="admin-pass-confirm"
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={updating}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: "8px" }} disabled={updating}>
              {updating ? "Saving Details..." : "Save Profile changes"}
            </button>
          </form>
        </div>

        {/* System Diagnostics & Utilities */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Diagnostic Info */}
          <div className="chart-card">
            <h3 className="card-title" style={{ marginBottom: "20px" }}>System Health</h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Database Core</span>
                <strong style={{ color: isDemo ? "var(--warning)" : "var(--success)" }}>
                  {isDemo ? "Local JSON DB" : "MongoDB Live"}
                </strong>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Connection URL</span>
                <code style={{ fontSize: "0.75rem", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "160px", whiteSpace: "nowrap" }}>
                  {process.env.NEXT_PUBLIC_MONGODB_URI || "Local Sim File"}
                </code>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Auth Token Mode</span>
                <strong>HTTP-Only Cookie JWT</strong>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>Next.js Core Version</span>
                <code>v15.x.x</code>
              </div>
            </div>
          </div>

          {/* Database Control Panel */}
          <div className="chart-card" style={{ borderColor: "rgba(239, 68, 68, 0.2)" }}>
            <h3 className="card-title" style={{ color: "var(--danger)", marginBottom: "16px" }}>System Administration</h3>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: "1.5", marginBottom: "20px" }}>
              Reset the local data storage to its default state. This deletes all custom student entries and restores the original sample topper profiles.
            </p>
            
            <button
              className="btn btn-danger"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={handleSeedDatabase}
              disabled={seeding}
            >
              {seeding ? (
                <>
                  <div className="spinner" />
                  <span>Resetting database...</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                  <span>Reset & Seed Database</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
