"use client";

import { useState, useEffect, useRef } from "react";

export default function ToppersPage() {
  const fileInputRef = useRef(null);

  const [toppers, setToppers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search filter
  const [searchTerm, setSearchTerm] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTopper, setEditingTopper] = useState(null); // null = add mode
  const [formName, setFormName] = useState("");
  const [formRank, setFormRank] = useState("");
  const [formScore, setFormScore] = useState("");
  const [formExamName, setFormExamName] = useState("");
  const [formYear, setFormYear] = useState(new Date().getFullYear());
  const [formTestimonial, setFormTestimonial] = useState("");
  const [formAvatar, setFormAvatar] = useState("");

  // Image Upload state
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    fetchToppers();
  }, []);

  const fetchToppers = async () => {
    try {
      const res = await fetch("/api/toppers");
      if (res.ok) {
        const result = await res.json();
        setToppers(result.data || []);
      } else {
        setError("Failed to fetch toppers data.");
      }
    } catch (err) {
      console.error(err);
      setError("Database fetch failure for toppers leaderboard.");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingTopper(null);
    setFormName("");
    setFormRank("");
    setFormScore("");
    setFormExamName("");
    setFormYear(new Date().getFullYear());
    setFormTestimonial("");
    setFormAvatar("");
    setIsModalOpen(true);
  };

  const openEditModal = (topper) => {
    setEditingTopper(topper);
    setFormName(topper.name);
    setFormRank(topper.rank);
    setFormScore(topper.score);
    setFormExamName(topper.examName);
    setFormYear(topper.year);
    setFormTestimonial(topper.testimonial || "");
    setFormAvatar(topper.avatar || "");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTopper(null);
  };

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
        setFormAvatar(data.url);
        setSuccess("Topper image uploaded successfully!");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed to upload image.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to media server.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formName || formRank === "" || formScore === "" || !formExamName || !formYear) {
      setError("Please fill in all required fields.");
      return;
    }

    const payload = {
      name: formName,
      rank: Number(formRank),
      score: Number(formScore),
      examName: formExamName,
      year: Number(formYear),
      testimonial: formTestimonial,
      avatar: formAvatar,
    };

    try {
      let res;
      if (editingTopper) {
        res = await fetch("/api/toppers", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingTopper._id, ...payload }),
        });
      } else {
        res = await fetch("/api/toppers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const result = await res.json();

      if (res.ok && result.success) {
        setSuccess(editingTopper ? "Featured topper updated!" : "New topper featured successfully!");
        fetchToppers();
        closeModal();
        setTimeout(() => setSuccess(""), 4000);
      } else {
        setError(result.error || "Failed to save topper record.");
      }
    } catch (err) {
      console.error(err);
      setError("Unable to process request.");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to remove this topper from the leaderboard?")) return;

    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/toppers?id=${id}`, {
        method: "DELETE",
      });

      const result = await res.json();

      if (res.ok && result.success) {
        setSuccess("Topper removed from wall of fame.");
        fetchToppers();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(result.error || "Failed to remove topper.");
      }
    } catch (err) {
      console.error(err);
      setError("Server connection issue.");
    }
  };

  const filteredToppers = toppers.filter((topper) =>
    topper.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    topper.examName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      {/* Notifications */}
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

      {/* Leaderboard Controls */}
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
              placeholder="Search toppers by name, exam..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button className="btn btn-primary" onClick={openAddModal}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            Feature Topper
          </button>
        </div>

        {/* Displaying as Cards (Better for Toppers wall layout) */}
        {loading ? (
          <div style={{ display: "flex", height: "300px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
            <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
            <span>Loading leaderboard wall...</span>
          </div>
        ) : filteredToppers.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            <span className="empty-state-title">No Toppers Featured Yet</span>
            <p className="empty-state-desc">Highlight high scoring students with testimonials to show on the main site.</p>
            <button className="btn btn-secondary btn-sm" onClick={openAddModal}>Add First Topper</button>
          </div>
        ) : (
          <div style={{ padding: "20px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "24px" }}>
            {filteredToppers.map((topper) => (
              <div key={topper._id} className="chart-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", padding: "20px" }}>
                
                {/* Score & Rank tags at top right */}
                <div style={{ position: "absolute", top: "16px", right: "16px", display: "flex", gap: "8px" }}>
                  <span style={{ backgroundColor: "var(--primary-glow)", color: "var(--primary)", fontSize: "0.7rem", padding: "4px 8px", borderRadius: "8px", fontWeight: "600" }}>
                    Rank {topper.rank}
                  </span>
                  <span style={{ backgroundColor: "var(--success-bg)", color: "var(--success)", fontSize: "0.7rem", padding: "4px 8px", borderRadius: "8px", fontWeight: "600" }}>
                    {topper.score}%
                  </span>
                </div>

                {/* Topper Info */}
                <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "16px" }}>
                  {topper.avatar ? (
                    <img src={topper.avatar} alt={topper.name} style={{ width: "60px", height: "60px", borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border-color)" }} />
                  ) : (
                    <div style={{ width: "60px", height: "60px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--primary-glow)", color: "var(--primary)", fontWeight: "bold", fontSize: "1.2rem", border: "2px solid var(--border-color)" }}>
                      {topper.name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 style={{ fontSize: "1rem", fontWeight: "700" }}>{topper.name}</h4>
                    <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "4px" }}>{topper.examName} ({topper.year})</p>
                  </div>
                </div>

                {/* Testimonial Quote */}
                <div style={{ flex: "1", backgroundColor: "var(--bg-primary)", padding: "12px", borderRadius: "var(--border-radius-sm)", fontSize: "0.82rem", color: "var(--text-secondary)", fontStyle: "italic", lineHeight: "1.4", marginBottom: "16px" }}>
                  "{topper.testimonial || "No testimonial shared yet."}"
                </div>

                {/* Actions */}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", borderTop: "1px solid var(--border-color)", paddingTop: "12px" }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(topper)}>
                    Edit Details
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(topper._id)} style={{ padding: "6px 10px" }}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Editor */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingTopper ? `Edit Topper: ${editingTopper.name}` : "Feature New Topper"}
              </h3>
              <button className="modal-close" onClick={closeModal}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Avatar Image Uploader */}
                <div className="form-group">
                  <label className="form-label">Topper Image</label>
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
                    
                    {formAvatar ? (
                      <div className="image-uploader-preview">
                        <img src={formAvatar} alt="Avatar" />
                      </div>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--text-muted)" }}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    )}

                    <div className="image-uploader-text">
                      {uploadingImage ? (
                        <span style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <span className="spinner" style={{ borderTopColor: "var(--primary)", borderColor: "var(--border-color)", width: "14px", height: "14px" }} /> Uploading...
                        </span>
                      ) : (
                        <>Click to <span>select headshot image</span> to upload</>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="topper-name">Student Name</label>
                  <input
                    id="topper-name"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Aditya Sharma"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="topper-rank">Rank Placement</label>
                    <input
                      id="topper-rank"
                      type="number"
                      min="1"
                      className="form-control"
                      placeholder="e.g. 1"
                      value={formRank}
                      onChange={(e) => setFormRank(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="topper-score">Score Achieved (%)</label>
                    <input
                      id="topper-score"
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      className="form-control"
                      placeholder="e.g. 98.5"
                      value={formScore}
                      onChange={(e) => setFormScore(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="topper-exam">Exam / Mock Test Name</label>
                    <input
                      id="topper-exam"
                      type="text"
                      className="form-control"
                      placeholder="e.g. JEE Grand Mock Test"
                      value={formExamName}
                      onChange={(e) => setFormExamName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="topper-year">Exam Year</label>
                    <input
                      id="topper-year"
                      type="number"
                      className="form-control"
                      placeholder="e.g. 2026"
                      value={formYear}
                      onChange={(e) => setFormYear(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: "0" }}>
                  <label className="form-label" htmlFor="topper-testimonial">Student Testimonial Quote</label>
                  <textarea
                    id="topper-testimonial"
                    className="form-control"
                    rows="3"
                    placeholder="Describe how the mock tests helped them succeed..."
                    value={formTestimonial}
                    onChange={(e) => setFormTestimonial(e.target.value)}
                    style={{ resize: "vertical", minHeight: "80px" }}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingTopper ? "Save Changes" : "Feature Topper"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
