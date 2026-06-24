"use client";

import { useState, useEffect } from "react";

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [planFilter, setPlanFilter] = useState("All");

  // Edit period modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [formEndDate, setFormEndDate] = useState("");
  const [formStatus, setFormStatus] = useState("active");

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const fetchSubscriptions = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/subscriptions");
      if (res.ok) {
        const result = await res.json();
        setSubscriptions(result.data || []);
      } else {
        setError("Failed to fetch subscriptions.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to fetch subscriptions from database.");
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (sub) => {
    setEditingSub(sub);
    setFormStatus(sub.status || "active");
    if (sub.endDate) {
      // Format to YYYY-MM-DD
      const d = new Date(sub.endDate);
      const dateString = d.toISOString().substring(0, 10);
      setFormEndDate(dateString);
    } else {
      setFormEndDate("");
    }
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingSub(null);
  };

  const handleUpdateSubscription = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formEndDate) {
      setError("Please specify a valid expiration date.");
      return;
    }

    try {
      const res = await fetch("/api/subscriptions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingSub._id,
          status: formStatus,
          endDate: new Date(formEndDate).toISOString(),
        }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess("Subscription updated successfully!");
        fetchSubscriptions();
        closeEditModal();
        setTimeout(() => setSuccess(""), 4000);
      } else {
        setError(result.error || "Failed to update subscription details.");
      }
    } catch (err) {
      console.error(err);
      setError("Server communication error.");
    }
  };

  const handleRevokeSubscription = async (id) => {
    if (!confirm("Are you sure you want to cancel/revoke this subscription? This will update status to 'cancelled' immediately.")) return;

    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/subscriptions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "cancelled" }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess("Subscription marked as cancelled.");
        fetchSubscriptions();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to cancel subscription.");
      }
    } catch (err) {
      console.error(err);
      setError("Network request failed.");
    }
  };

  const handleDeleteSubscription = async (id) => {
    if (!confirm("Are you sure you want to delete this subscription record? This removes the billing log entirely!")) return;

    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/subscriptions?id=${id}`, {
        method: "DELETE",
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess("Subscription log removed.");
        fetchSubscriptions();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to delete subscription.");
      }
    } catch (err) {
      console.error(err);
      setError("Network delete request failed.");
    }
  };

  // Get metrics
  const totalCount = subscriptions.length;
  const activeCount = subscriptions.filter((s) => s.status === "active").length;
  const expiredCount = subscriptions.filter((s) => s.status === "expired").length;
  const cancelledCount = subscriptions.filter((s) => s.status === "cancelled").length;
  
  // Calculate total revenue from payment amounts safely
  const totalRevenue = subscriptions.reduce((sum, sub) => {
    if (sub.status === "active" && sub.paymentId?.status === "completed") {
      return sum + (sub.paymentId?.amount || sub.planId?.price || 0);
    }
    return sum;
  }, 0);

  // Extract unique plans for filter dropdown
  const uniquePlans = [...new Set(subscriptions.map((s) => s.planId?.name).filter(Boolean))];

  // Filter subscriptions list
  const filteredSubscriptions = subscriptions.filter((sub) => {
    if (!sub) return false;
    const uName = (sub.userId?.name || "Deleted User").toLowerCase();
    const uEmail = (sub.userId?.email || "").toLowerCase();
    const planName = (sub.planId?.name || "Unknown Plan").toLowerCase();
    const status = sub.status || "active";

    const matchesSearch = uName.includes(searchTerm.toLowerCase()) || uEmail.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "All" || status.toLowerCase() === statusFilter.toLowerCase();
    const matchesPlan = planFilter === "All" || planName === planFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesPlan;
  });

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case "active":
        return { color: "var(--success)", backgroundColor: "var(--success-bg)" };
      case "expired":
        return { color: "var(--text-secondary)", backgroundColor: "var(--border-color)" };
      case "cancelled":
        return { color: "var(--danger)", backgroundColor: "var(--danger-bg)" };
      default:
        return { color: "var(--text-muted)", backgroundColor: "var(--border-color)" };
    }
  };

  const getRemainingDays = (endDate) => {
    if (!endDate) return "—";
    const end = new Date(endDate);
    const now = new Date();
    const diffTime = end - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return "Expired";
    return `${diffDays} days left`;
  };

  return (
    <div>
      {/* Alert Banners */}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: "20px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: "20px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="stats-grid" style={{ marginBottom: "24px" }}>
        <div className="stat-card success">
          <div className="stat-info">
            <span className="stat-label">Active Memberships</span>
            <span className="stat-value">{activeCount}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              out of {totalCount} total entries
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
        </div>

        <div className="stat-card primary">
          <div className="stat-info">
            <span className="stat-label">Projected Revenue</span>
            <span className="stat-value">₹{totalRevenue}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              from active completed payments
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
        </div>

        <div className="stat-card danger">
          <div className="stat-info">
            <span className="stat-label">Cancelled / Revoked</span>
            <span className="stat-value">{cancelledCount}</span>
            <span className="stat-trend down">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>
              {expiredCount} expired slots
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          </div>
        </div>
      </div>

      {/* Directory & Controls */}
      <div className="table-wrapper">
        <div className="table-controls">
          <div className="search-input-wrapper">
            <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input
              type="text"
              placeholder="Search subscriber name or email..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <select
              className="form-control"
              style={{ width: "160px", padding: "8px 12px" }}
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
            >
              <option value="All">All Plans</option>
              {uniquePlans.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            <select
              className="form-control"
              style={{ width: "135px", padding: "8px 12px" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Expired">Expired</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Subscriptions Table */}
        {loading ? (
          <div style={{ display: "flex", height: "300px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
            <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
            <span>Fetching subscription records...</span>
          </div>
        ) : filteredSubscriptions.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="5" width="20" height="14" rx="2" ry="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            <span className="empty-state-title">No Subscriptions Found</span>
            <p className="empty-state-desc">There are no active purchase records mapping these parameters.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Subscriber</th>
                  <th>Subscription Tier</th>
                  <th>Payment Details</th>
                  <th>Period Dates</th>
                  <th>Countdown</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubscriptions.map((sub) => {
                  const user = sub.userId || {};
                  const plan = sub.planId || {};
                  const payment = sub.paymentId || {};

                  return (
                    <tr key={sub._id}>
                      <td>
                        <div className="user-info-cell">
                          {user.image ? (
                            <img src={user.image} className="user-avatar" alt="" />
                          ) : (
                            <div className="user-avatar">{(user.name || "User").substring(0, 2).toUpperCase()}</div>
                          )}
                          <div>
                            <div className="user-name">{user.name || "Deleted User"}</div>
                            <div className="user-email">{user.email || "No Email"}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: "600", color: "var(--text-primary)" }}>{plan.name || "Custom plan"}</div>
                        <div style={{ fontSize: "0.8rem", color: "var(--primary)", marginTop: "2px" }}>
                          ₹{plan.price || 0} • {plan.durationDays || 30} days
                        </div>
                      </td>
                      <td>
                        {payment.transactionId ? (
                          <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                            <div>Gateway: <strong>{payment.paymentGateway || "Razorpay"}</strong></div>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>
                              TxID: <code>{payment.transactionId}</code>
                            </div>
                          </div>
                        ) : (
                          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Manual / Admin Allocated</span>
                        )}
                      </td>
                      <td>
                        <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                          <div>Start: {sub.startDate ? new Date(sub.startDate).toLocaleDateString() : "—"}</div>
                          <div style={{ marginTop: "2px" }}>End: {sub.endDate ? new Date(sub.endDate).toLocaleDateString() : "—"}</div>
                        </div>
                      </td>
                      <td>
                        <span style={{
                          fontSize: "0.82rem",
                          fontWeight: "600",
                          color: (sub.status === "active" && getRemainingDays(sub.endDate) !== "Expired") ? "var(--primary)" : "var(--text-muted)"
                        }}>
                          {getRemainingDays(sub.endDate)}
                        </span>
                      </td>
                      <td>
                        <span
                          className="status-badge"
                          style={getStatusBadgeStyle(sub.status)}
                        >
                          {sub.status || "active"}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div className="actions-cell" style={{ justifyContent: "flex-end", gap: "8px" }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ padding: "4px 8px", fontSize: "0.8rem" }}
                            onClick={() => openEditModal(sub)}
                          >
                            Edit Dates
                          </button>
                          {sub.status === "active" && (
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ padding: "4px 8px", fontSize: "0.8rem", color: "var(--danger)" }}
                              onClick={() => handleRevokeSubscription(sub._id)}
                            >
                              Revoke
                            </button>
                          )}
                          <button
                            className="btn-icon-action delete"
                            onClick={() => handleDeleteSubscription(sub._id)}
                            title="Delete Subscription Entry"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit dates modal */}
      {isEditModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3 className="modal-title">Edit Subscription Period</h3>
              <button className="modal-close" onClick={closeEditModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleUpdateSubscription}>
              <div className="modal-body">
                <div style={{ marginBottom: "16px", fontSize: "0.9rem" }}>
                  Subscriber: <strong>{editingSub?.userId?.name || "Deleted User"}</strong>
                  <br />
                  Plan: <strong>{editingSub?.planId?.name || "Unknown Plan"}</strong>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="sub-status">Status</label>
                  <select
                    id="sub-status"
                    className="form-control"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="expired">Expired</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="sub-enddate">Expiration Date</label>
                  <input
                    id="sub-enddate"
                    type="date"
                    className="form-control"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeEditModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
