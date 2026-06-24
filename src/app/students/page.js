"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";

export default function StudentsPage() {
  const searchParams = useSearchParams();
  const fileInputRef = useRef(null);

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [subscriptionFilter, setSubscriptionFilter] = useState("All");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null); // null means adding
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formSubscription, setFormSubscription] = useState("free");
  const [formPaymentStatus, setFormPaymentStatus] = useState("free");
  const [formImage, setFormImage] = useState("");

  // Image upload state
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    fetchStudents();
    
    // Check if redirect query asks to open new form
    if (searchParams.get("action") === "new") {
      openAddModal();
    }
  }, [searchParams]);

  const fetchStudents = async () => {
    try {
      const res = await fetch("/api/students");
      if (res.ok) {
        const result = await res.json();
        setStudents(result.data || []);
      } else {
        setError("Failed to fetch students.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to fetch students. Database error.");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setFormName("");
    setFormEmail("");
    setFormPhone("");
    setFormSubscription("free");
    setFormPaymentStatus("free");
    setFormImage("");
    setIsModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setFormName(student.name);
    setFormEmail(student.email);
    setFormPhone(student.phone || "");
    setFormSubscription(student.subscription || "free");
    setFormPaymentStatus(student.paymentStatus || "free");
    setFormImage(student.image || "");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
  };

  // Image Upload handler
  const handleImageChange = async (e) => {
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
        setFormImage(data.url);
        setSuccess("Profile picture uploaded!");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed to upload image.");
      }
    } catch (err) {
      console.error("Image upload request failed:", err);
      setError("Network error uploading image.");
    } finally {
      setUploadingImage(false);
    }
  };

  // Form Submit (Create/Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formName || !formEmail) {
      setError("Name and Email are required fields.");
      return;
    }

    const payload = {
      name: formName,
      email: formEmail,
      phone: formPhone,
      subscription: formSubscription,
      paymentStatus: formPaymentStatus,
      image: formImage,
    };

    try {
      let res;
      if (editingStudent) {
        // Update
        res = await fetch("/api/students", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingStudent._id, ...payload }),
        });
      } else {
        // Create
        res = await fetch("/api/students", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const result = await res.json();

      if (res.ok && result.success) {
        setSuccess(editingStudent ? "Student updated successfully!" : "Student added successfully!");
        fetchStudents();
        closeModal();
        setTimeout(() => setSuccess(""), 4000);
      } else {
        setError(result.error || "Failed to save student record.");
      }
    } catch (err) {
      console.error(err);
      setError("Server connection failure.");
    }
  };

  // Delete Handler
  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this student record? This cannot be undone.")) return;

    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/students?id=${id}`, {
        method: "DELETE",
      });

      const result = await res.json();

      if (res.ok && result.success) {
        setSuccess("Student record deleted.");
        fetchStudents();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to delete student.");
      }
    } catch (err) {
      console.error(err);
      setError("Server error during deletion.");
    }
  };

  // Filter students based on search term and dropdown status
  const filteredStudents = students.filter((student) => {
    if (!student) return false;
    
    const name = (student.name || "").toLowerCase();
    const email = (student.email || "").toLowerCase();
    const phone = student.phone || "";
    const subscription = (student.subscription || "free").toLowerCase();

    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) ||
      phone.includes(searchTerm) ||
      email.includes(searchTerm.toLowerCase());

    const matchesSubscription =
      subscriptionFilter === "All" ||
      subscription === subscriptionFilter.toLowerCase();

    return matchesSearch && matchesSubscription;
  });

  // Dynamic Badge Color mapping based on values
  const getBadgeStyle = (value) => {
    const v = (value || "").toLowerCase();
    if (v === "paid" || v === "completed" || v === "success") {
      return { color: "var(--success)", backgroundColor: "var(--success-bg)" };
    }
    if (v === "pending") {
      return { color: "var(--warning)", backgroundColor: "var(--warning-bg)" };
    }
    return { color: "var(--text-secondary)", backgroundColor: "var(--border-color)" };
  };

  return (
    <div>
      {/* Alert Banners */}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: "20px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: "20px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{error}</span>
        </div>
      )}

      {/* Directory Controls */}
      <div className="table-wrapper">
        <div className="table-controls">
          <div className="search-input-wrapper">
            <svg
              className="search-icon"
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <select
              className="form-control"
              style={{ width: "160px", padding: "8px 12px" }}
              value={subscriptionFilter}
              onChange={(e) => setSubscriptionFilter(e.target.value)}
            >
              <option value="All">All Subscriptions</option>
              <option value="Paid">Paid</option>
              <option value="Free">Free</option>
            </select>

            <button className="btn btn-primary" onClick={openAddModal}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Student
            </button>
          </div>
        </div>

        {/* Students Table */}
        {loading ? (
          <div style={{ display: "flex", height: "300px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
            <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
            <span>Fetching students list...</span>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <span className="empty-state-title">No Students Found</span>
            <p className="empty-state-desc">Try clearing your filters or add a new student record to this database.</p>
            <button className="btn btn-secondary btn-sm" onClick={openAddModal}>Add New Student</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Student Info</th>
                  <th>Phone Number</th>
                  <th>Subscription</th>
                  <th>Payment Status</th>
                  <th>Joined Date</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student._id}>
                    <td>
                      <div className="user-info-cell">
                        {student.image ? (
                          <img src={student.image} className="user-avatar" alt="" />
                        ) : (
                          <div className="user-avatar">{(student.name || "User").substring(0, 2).toUpperCase()}</div>
                        )}
                        <div>
                          <div className="user-name">{student.name || "Unnamed User"}</div>
                          <div className="user-email">{student.email || "No Email"}</div>
                        </div>
                      </div>
                    </td>
                    <td><code>{student.phone || "N/A"}</code></td>
                    <td>
                      <span
                        className="status-badge"
                        style={getBadgeStyle(student.subscription)}
                      >
                        {student.subscription || "free"}
                      </span>
                    </td>
                    <td>
                      <span
                        className="status-badge"
                        style={getBadgeStyle(student.paymentStatus)}
                      >
                        {student.paymentStatus || "free"}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        {student.createdAt
                          ? new Date(student.createdAt).toLocaleDateString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })
                          : "N/A"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className="actions-cell" style={{ justifyContent: "flex-end" }}>
                        <button
                          className="btn-icon-action edit"
                          onClick={() => openEditModal(student)}
                          title="Edit Student"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        </button>
                        <button
                          className="btn-icon-action delete"
                          onClick={() => handleDelete(student._id)}
                          title="Delete Student"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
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

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? `Edit Student: ${editingStudent.name}` : "Add New Student Record"}
              </h3>
              <button className="modal-close" onClick={closeModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Image Upload box */}
                <div className="form-group">
                  <label className="form-label">Profile Image (Avatar)</label>
                  <div
                    className="image-uploader-box"
                    onClick={() => fileInputRef.current.click()}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageChange}
                      accept="image/*"
                      style={{ display: "none" }}
                    />
                    
                    {formImage ? (
                      <div className="image-uploader-preview">
                        <img src={formImage} alt="Avatar Preview" />
                      </div>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--text-muted)" }}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    )}

                    <div className="image-uploader-text">
                      {uploadingImage ? (
                        <span style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <span className="spinner" style={{ borderTopColor: "var(--primary)", borderColor: "var(--border-color)", width: "14px", height: "14px" }} /> Uploading image...
                        </span>
                      ) : (
                        <>Click to <span>select profile picture</span> to upload</>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="student-name">Full Name</label>
                    <input
                      id="student-name"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Arati Sahoo"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="student-email">Email Address</label>
                    <input
                      id="student-email"
                      type="email"
                      className="form-control"
                      placeholder="e.g. sahuarati557@gmail.com"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="student-phone">Phone Number</label>
                  <input
                    id="student-phone"
                    type="tel"
                    className="form-control"
                    placeholder="e.g. 6371889668"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="student-subscription">Subscription</label>
                    <select
                      id="student-subscription"
                      className="form-control"
                      value={formSubscription}
                      onChange={(e) => setFormSubscription(e.target.value)}
                    >
                      <option value="free">free</option>
                      <option value="paid">paid</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="student-payment">Payment Status</label>
                    <select
                      id="student-payment"
                      className="form-control"
                      value={formPaymentStatus}
                      onChange={(e) => setFormPaymentStatus(e.target.value)}
                    >
                      <option value="free">free</option>
                      <option value="paid">paid</option>
                      <option value="pending">pending</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingStudent ? "Save Changes" : "Create Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
