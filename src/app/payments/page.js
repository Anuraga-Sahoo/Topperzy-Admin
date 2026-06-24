"use client";

import { useState, useEffect } from "react";

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [gatewayFilter, setGatewayFilter] = useState("All");

  // Edit status modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [formStatus, setFormStatus] = useState("pending");

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/payments");
      if (res.ok) {
        const result = await res.json();
        setPayments(result.data || []);
      } else {
        setError("Failed to fetch payments data.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to transaction database.");
    } finally {
      setLoading(false);
    }
  };

  const openStatusModal = (payment) => {
    setSelectedPayment(payment);
    setFormStatus(payment.status || "pending");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedPayment(null);
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/payments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedPayment._id,
          status: formStatus,
        }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess("Transaction status updated successfully!");
        fetchPayments();
        closeModal();
        setTimeout(() => setSuccess(""), 4000);
      } else {
        setError(result.error || "Failed to update transaction status.");
      }
    } catch (err) {
      console.error(err);
      setError("Server connection failure.");
    }
  };

  // Metrics calculations
  const totalCount = payments.length;
  const completedCount = payments.filter((p) => p.status === "completed").length;
  const pendingCount = payments.filter((p) => p.status === "pending").length;
  const failedCount = payments.filter((p) => p.status === "failed").length;
  const refundedCount = payments.filter((p) => p.status === "refunded").length;

  const totalRevenue = payments.reduce((sum, p) => {
    if (p.status === "completed") {
      return sum + (p.amount || 0);
    }
    return sum;
  }, 0);

  const totalRefunded = payments.reduce((sum, p) => {
    if (p.status === "refunded") {
      return sum + (p.amount || 0);
    }
    return sum;
  }, 0);

  // Filter payments list
  const filteredPayments = payments.filter((payment) => {
    if (!payment) return false;
    const name = (payment.userId?.name || "Deleted User").toLowerCase();
    const email = (payment.userId?.email || "").toLowerCase();
    const txId = (payment.transactionId || "").toLowerCase();
    const status = payment.status || "pending";
    const gateway = payment.paymentGateway || "Razorpay";

    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) ||
      email.includes(searchTerm.toLowerCase()) ||
      txId.includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "All" || status === statusFilter.toLowerCase();
    const matchesGateway = gatewayFilter === "All" || gateway.toLowerCase() === gatewayFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesGateway;
  });

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case "completed":
        return { color: "var(--success)", backgroundColor: "var(--success-bg)" };
      case "pending":
        return { color: "var(--warning)", backgroundColor: "var(--warning-bg)" };
      case "failed":
        return { color: "var(--danger)", backgroundColor: "var(--danger-bg)" };
      case "refunded":
        return { color: "var(--primary)", backgroundColor: "var(--primary-bg)" };
      default:
        return { color: "var(--text-muted)", backgroundColor: "var(--border-color)" };
    }
  };

  const getGateways = () => {
    return ["All", ...new Set(payments.map((p) => p.paymentGateway || "Razorpay"))];
  };

  return (
    <div>
      {/* Alerts */}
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

      {/* Metrics Cards */}
      <div className="stats-grid" style={{ marginBottom: "24px" }}>
        <div className="stat-card success">
          <div className="stat-info">
            <span className="stat-label">Total Revenue Collected</span>
            <span className="stat-value">₹{totalRevenue}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              {completedCount} successful checkouts
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
        </div>

        <div className="stat-card danger">
          <div className="stat-info">
            <span className="stat-label">Refunds Processed</span>
            <span className="stat-value">₹{totalRefunded}</span>
            <span className="stat-trend down">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>
              {refundedCount} transactions refunded
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2.5 2v6h6M21.5 22v-6h-6"/><path d="M22 11.5A10 10 0 0 0 9.5 2.5M2 12.5a10 10 0 0 0 12.5 9"/></svg>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-info">
            <span className="stat-label">Checkout Pipeline</span>
            <span className="stat-value">{pendingCount}</span>
            <span className="stat-trend warning">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              {failedCount} failed connection attempts
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
        </div>
      </div>

      <div className="table-wrapper">
        <div className="table-controls">
          <div className="search-input-wrapper">
            <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input
              type="text"
              placeholder="Search by student info, TxID..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <select
              className="form-control"
              style={{ width: "150px", padding: "8px 12px" }}
              value={gatewayFilter}
              onChange={(e) => setGatewayFilter(e.target.value)}
            >
              {getGateways().map((gw) => (
                <option key={gw} value={gw}>{gw === "All" ? "All Gateways" : gw}</option>
              ))}
            </select>

            <select
              className="form-control"
              style={{ width: "140px", padding: "8px 12px" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Completed">Completed</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
        </div>

        {/* Ledger Table */}
        {loading ? (
          <div style={{ display: "flex", height: "300px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
            <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
            <span>Fetching ledger logs...</span>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
            <span className="empty-state-title">No Transactions Recorded</span>
            <p className="empty-state-desc">Transactions are populated dynamically as student checkouts complete.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Subscriber</th>
                  <th>Transaction ID</th>
                  <th>Purchased Package</th>
                  <th>Amount Paid</th>
                  <th>Payment Gateway</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((pay) => {
                  const user = pay.userId || {};
                  const plan = pay.planId || {};

                  return (
                    <tr key={pay._id}>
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
                        <code style={{ fontSize: "0.82rem" }}>{pay.transactionId}</code>
                      </td>
                      <td>
                        <div style={{ fontWeight: "600", color: "var(--text-primary)" }}>{plan.name || "Custom plan"}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>
                          ID: <code>{plan._id || "—"}</code>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>₹{pay.amount}</span>
                      </td>
                      <td>
                        <span style={{ fontSize: "0.85rem" }}>{pay.paymentGateway || "Razorpay"}</span>
                      </td>
                      <td>
                        <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                          {pay.createdAt ? new Date(pay.createdAt).toLocaleString() : "—"}
                        </span>
                      </td>
                      <td>
                        <span
                          className="status-badge"
                          style={getStatusBadgeStyle(pay.status)}
                        >
                          {pay.status || "pending"}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: "4px 8px", fontSize: "0.8rem" }}
                          onClick={() => openStatusModal(pay)}
                        >
                          Change Status
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Change Status Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3 className="modal-title">Update Transaction Status</h3>
              <button className="modal-close" onClick={closeModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleUpdateStatus}>
              <div className="modal-body">
                <div style={{ marginBottom: "16px", fontSize: "0.9rem" }}>
                  Transaction ID: <code>{selectedPayment?.transactionId}</code>
                  <br />
                  Subscriber: <strong>{selectedPayment?.userId?.name || "Deleted User"}</strong>
                  <br />
                  Amount: <strong>₹{selectedPayment?.amount}</strong>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="pay-status">Status</label>
                  <select
                    id="pay-status"
                    className="form-control"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
