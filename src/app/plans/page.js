"use client";

import { useState, useEffect } from "react";

export default function PlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search filter
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null); // null = adding
  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formDuration, setFormDuration] = useState(30);
  const [formDescription, setFormDescription] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formFeatures, setFormFeatures] = useState([]); // list of strings
  const [newFeatureText, setNewFeatureText] = useState("");

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/plans");
      if (res.ok) {
        const result = await res.json();
        setPlans(result.data || []);
      } else {
        setError("Failed to fetch pricing plans.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to plans database.");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingPlan(null);
    setFormName("");
    setFormPrice("");
    setFormDuration(30);
    setFormDescription("");
    setFormIsActive(true);
    setFormFeatures([]);
    setNewFeatureText("");
    setIsModalOpen(true);
  };

  const openEditModal = (plan) => {
    setEditingPlan(plan);
    setFormName(plan.name || "");
    setFormPrice(plan.price !== undefined ? plan.price : "");
    setFormDuration(plan.durationDays || 30);
    setFormDescription(plan.description || "");
    setFormIsActive(plan.isActive !== undefined ? !!plan.isActive : true);
    setFormFeatures(plan.features || []);
    setNewFeatureText("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingPlan(null);
  };

  // Feature list handlers
  const addFeature = () => {
    if (!newFeatureText.trim()) return;
    setFormFeatures([...formFeatures, newFeatureText.trim()]);
    setNewFeatureText("");
  };

  const removeFeature = (idx) => {
    setFormFeatures(formFeatures.filter((_, i) => i !== idx));
  };

  // Submit plan
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formName || formPrice === "") {
      setError("Plan name and price are required.");
      return;
    }

    const payload = {
      name: formName,
      price: Number(formPrice),
      durationDays: Number(formDuration),
      description: formDescription,
      features: formFeatures,
      isActive: formIsActive,
    };

    try {
      let res;
      if (editingPlan) {
        res = await fetch("/api/plans", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingPlan._id, ...payload }),
        });
      } else {
        res = await fetch("/api/plans", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess(editingPlan ? "Pricing plan updated!" : "New pricing plan created!");
        fetchPlans();
        closeModal();
        setTimeout(() => setSuccess(""), 4000);
      } else {
        setError(result.error || "Failed to save plan.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error saving pricing plan.");
    }
  };

  // Toggle active status directly
  const handleToggleActive = async (plan) => {
    setError("");
    setSuccess("");
    const nextActive = !plan.isActive;

    try {
      const res = await fetch("/api/plans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: plan._id, isActive: nextActive }),
      });

      if (res.ok) {
        setPlans((prev) =>
          prev.map((p) => (p._id === plan._id ? { ...p, isActive: nextActive } : p))
        );
        setSuccess(`Plan "${plan.name}" has been ${nextActive ? "activated" : "deactivated"}.`);
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError("Failed to toggle plan status.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to update status due to network error.");
    }
  };

  // Delete plan
  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this pricing plan? Active subscriptions linked to this plan will remain valid but plan details will not be retrievable.")) return;

    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/plans?id=${id}`, {
        method: "DELETE",
      });

      const result = await res.json();
      if (res.ok && result.success) {
        setSuccess("Pricing plan deleted.");
        fetchPlans();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to delete plan.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to API.");
    }
  };

  // Filter plans
  const filteredPlans = plans.filter((plan) => {
    if (!plan) return false;
    const name = (plan.name || "").toLowerCase();
    const desc = (plan.description || "").toLowerCase();
    const isActive = !!plan.isActive;

    const matchesSearch = name.includes(searchTerm.toLowerCase()) || desc.includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Active" && isActive) ||
      (statusFilter === "Inactive" && !isActive);

    return matchesSearch && matchesStatus;
  });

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

      <div className="table-wrapper">
        <div className="table-controls">
          <div className="search-input-wrapper">
            <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input
              type="text"
              placeholder="Search plans by name, features..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <select
              className="form-control"
              style={{ width: "150px", padding: "8px 12px" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Tiers</option>
              <option value="Active">Active Tiers</option>
              <option value="Inactive">Inactive Tiers</option>
            </select>

            <button className="btn btn-primary" onClick={openAddModal}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Pricing Plan
            </button>
          </div>
        </div>

        {/* Plans Ledger */}
        {loading ? (
          <div style={{ display: "flex", height: "300px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
            <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
            <span>Fetching pricing structures...</span>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
            <span className="empty-state-title">No Plans Defined</span>
            <p className="empty-state-desc">Define your first subscription package (duration, features, pricing) to start enrollment.</p>
            <button className="btn btn-secondary btn-sm" onClick={openAddModal}>Create Pricing Plan</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Plan Title</th>
                  <th>Price</th>
                  <th>Validity period</th>
                  <th>Features Included</th>
                  <th>Short Description</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlans.map((plan) => (
                  <tr key={plan._id}>
                    <td>
                      <div style={{ fontWeight: "600", color: "var(--text-primary)" }}>{plan.name}</div>
                    </td>
                    <td>
                      <code style={{ fontSize: "1rem", color: "var(--primary)" }}>₹{plan.price}</code>
                    </td>
                    <td>
                      <code>{plan.durationDays} Days</code>
                    </td>
                    <td>
                      <ul style={{ paddingLeft: "16px", fontSize: "0.8rem", color: "var(--text-secondary)", margin: 0, listStyleType: "disc" }}>
                        {(plan.features || []).map((feat, i) => (
                          <li key={i}>{feat}</li>
                        ))}
                        {(plan.features || []).length === 0 && <span style={{ color: "var(--text-muted)" }}>None listed</span>}
                      </ul>
                    </td>
                    <td>
                      <div style={{ maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "0.85rem", color: "var(--text-secondary)" }} title={plan.description}>
                        {plan.description || "—"}
                      </div>
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleActive(plan)}
                        className="status-badge"
                        style={{
                          border: "none",
                          cursor: "pointer",
                          fontWeight: "600",
                          backgroundColor: plan.isActive ? "var(--success-bg)" : "var(--border-color)",
                          color: plan.isActive ? "var(--success)" : "var(--text-muted)"
                        }}
                      >
                        {plan.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className="actions-cell" style={{ justifyContent: "flex-end" }}>
                        <button
                          className="btn-icon-action edit"
                          onClick={() => openEditModal(plan)}
                          title="Edit Pricing Plan"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        </button>
                        <button
                          className="btn-icon-action delete"
                          onClick={() => handleDelete(plan._id)}
                          title="Delete Pricing Plan"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingPlan ? `Edit Pricing Plan: ${editingPlan.name}` : "Create Pricing Plan"}
              </h3>
              <button className="modal-close" onClick={closeModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="plan-name">Plan Name</label>
                    <input
                      id="plan-name"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Premium Monthly"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "30px" }}>
                    <input
                      id="plan-active"
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      style={{ width: "20px", height: "20px", cursor: "pointer" }}
                    />
                    <label htmlFor="plan-active" className="form-label" style={{ marginBottom: 0, cursor: "pointer" }}>Plan is Active</label>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="plan-price">Price (INR)</label>
                    <input
                      id="plan-price"
                      type="number"
                      className="form-control"
                      placeholder="e.g. 499"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      min={0}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="plan-duration">Validity Period (Days)</label>
                    <input
                      id="plan-duration"
                      type="number"
                      className="form-control"
                      placeholder="e.g. 30"
                      value={formDuration}
                      onChange={(e) => setFormDuration(e.target.value)}
                      min={1}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="plan-desc">Short Description</label>
                  <input
                    id="plan-desc"
                    type="text"
                    className="form-control"
                    placeholder="Short summary of this package..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                  />
                </div>

                {/* Features Tag List */}
                <div className="form-group">
                  <label className="form-label">Plan Features List</label>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Unlimited mock tests access"
                      value={newFeatureText}
                      onChange={(e) => setNewFeatureText(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addFeature(); } }}
                    />
                    <button type="button" className="btn btn-primary" onClick={addFeature}>Add</button>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {formFeatures.map((feat, idx) => (
                      <span
                        key={idx}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "4px 10px",
                          borderRadius: "20px",
                          backgroundColor: "var(--bg-secondary)",
                          border: "1px solid var(--border-color)",
                          fontSize: "0.8rem",
                          color: "var(--text-secondary)"
                        }}
                      >
                        {feat}
                        <button
                          type="button"
                          onClick={() => removeFeature(idx)}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--danger)",
                            cursor: "pointer",
                            fontSize: "1.1rem",
                            display: "inline-flex",
                            alignItems: "center"
                          }}
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                    {formFeatures.length === 0 && (
                      <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>No features added to this plan yet.</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPlan ? "Save Plan" : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
