"use client";

import { useState, useEffect, useRef } from "react";

export default function UploadPage() {
  const fileInputRef = useRef(null);

  const [uploads, setUploads] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copiedUrl, setCopiedUrl] = useState("");

  // Load uploaded images from database on mount
  useEffect(() => {
    const fetchUploads = async () => {
      try {
        const res = await fetch("/api/upload");
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setUploads(data.data || []);
          }
        }
      } catch (err) {
        console.error("Failed to load uploads from DB:", err);
      }
    };
    fetchUploads();
  }, []);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      uploadFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (PNG, JPG, SVG, WebP).");
      return;
    }

    setUploading(true);
    setProgress(15);
    setError("");
    setSuccess("");

    const formData = new FormData();
    formData.append("file", file);

    // Simulate progress ticks
    const interval = setInterval(() => {
      setProgress((prev) => (prev < 80 ? prev + 12 : prev));
    }, 200);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      clearInterval(interval);
      setProgress(100);

      const data = await res.json();

      if (res.ok && data.success) {
        setSuccess("Image uploaded successfully to Cloudinary & Database!");
        const dbUpload = data.data;
        setUploads((prev) => [dbUpload, ...prev]);
        setTimeout(() => {
          setSuccess("");
          setProgress(0);
          setUploading(false);
        }, 2000);
      } else {
        setError(data.error || "Failed to upload image.");
        setUploading(false);
      }
    } catch (err) {
      clearInterval(interval);
      console.error(err);
      setError("Server network connection failed during upload.");
      setUploading(false);
    }
  };

  const deleteUpload = async (id) => {
    if (!confirm("Permanently delete this image from Cloudinary and the database?")) return;
    try {
      const res = await fetch(`/api/upload?id=${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUploads((prev) => prev.filter((u) => (u._id || u.id) !== id));
        setSuccess("Image deleted successfully!");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed to delete image.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to delete image.");
    }
  };

  const copyToClipboard = (url) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(""), 2000);
  };

  return (
    <div>
      {/* Alert Notices */}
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

      {/* Cloudinary Info Guide */}
      <div className="alert alert-success" style={{ backgroundColor: "var(--primary-glow)", borderColor: "var(--primary-hover)", color: "var(--text-primary)", marginBottom: "24px" }}>
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--primary)" }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="9" x2="12.01" y2="9"/></svg>
        <span style={{ fontSize: "0.85rem", lineHeight: "1.4" }}>
          <strong>Cloudinary Storage Active</strong>: Images uploaded here are processed through the backend upload API. You can copy the generated secure image URLs and paste them into the Studen/Topper forms as custom avatar locations.
        </span>
      </div>

      <div className="dashboard-row" style={{ gridTemplateColumns: "1fr" }}>
        {/* Upload Zone Card */}
        <div className="chart-card">
          <h3 className="card-title" style={{ marginBottom: "16px" }}>Upload Media Assets</h3>
          
          <div
            className={`image-uploader-box ${dragActive ? "drag-active" : ""}`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current.click()}
            style={{
              padding: "50px 24px",
              borderColor: dragActive ? "var(--primary)" : "var(--border-color)",
              backgroundColor: dragActive ? "var(--primary-glow)" : "var(--bg-primary)"
            }}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              style={{ display: "none" }}
            />

            <div style={{
              width: "60px",
              height: "60px",
              borderRadius: "50%",
              backgroundColor: "var(--bg-secondary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--primary)",
              border: "1px solid var(--border-color)",
              marginBottom: "8px"
            }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>

            <div className="image-uploader-text" style={{ fontSize: "0.95rem" }}>
              Drag and drop your image file here, or <span>browse files</span>
            </div>
            <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Supports PNG, JPG, SVG, WebP, GIF (Max 5MB)</p>
          </div>

          {/* Progress Bar */}
          {uploading && (
            <div style={{ marginTop: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "8px", fontWeight: "600" }}>
                <span>Uploading file...</span>
                <span>{progress}%</span>
              </div>
              <div style={{ width: "100%", height: "8px", backgroundColor: "var(--bg-primary)", borderRadius: "4px", overflow: "hidden" }}>
                <div style={{ width: `${progress}%`, height: "100%", backgroundColor: "var(--primary)", borderRadius: "4px", transition: "width 0.1s ease" }} />
              </div>
            </div>
          )}
        </div>

        {/* Gallery Card */}
        <div className="chart-card">
          <h3 className="card-title" style={{ marginBottom: "20px" }}>Recent Asset Uploads ({uploads.length})</h3>
          
          {uploads.length === 0 ? (
            <div className="empty-state" style={{ padding: "40px 0" }}>
              <svg className="empty-state-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <span className="empty-state-title">No Uploads Listed</span>
              <p className="empty-state-desc">Images uploaded to Cloudinary during this session will appear here for easy copy-pasting.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "20px" }}>
              {uploads.map((file) => {
                const isCopied = copiedUrl === file.url;
                const uploadId = file._id || file.id;
                return (
                  <div key={uploadId} className="table-wrapper" style={{ margin: "0", display: "flex", flexDirection: "column", justifyContent: "space-between", overflow: "hidden" }}>
                    
                    {/* Thumbnail */}
                    <div style={{ height: "140px", backgroundColor: "var(--bg-primary)", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyItems: "center" }}>
                      <img src={file.url} alt={file.name} style={{ width: "100%", height: "100%", objectFit: "contain", borderBottom: "1px solid var(--border-color)" }} />
                      <button
                        onClick={() => deleteUpload(uploadId)}
                        style={{
                          position: "absolute",
                          top: "8px",
                          right: "8px",
                          backgroundColor: "rgba(239, 68, 68, 0.9)",
                          border: "none",
                          color: "white",
                          padding: "6px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        }}
                        title="Remove permanently"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                    </div>

                    {/* Metadata & Copy Action */}
                    <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "0.8rem", fontWeight: "600" }} title={file.name}>
                        {file.name}
                      </div>
                      
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "var(--text-muted)" }}>
                        <span>{file.size}</span>
                        <span>{file.uploadedAt || (file.createdAt ? new Date(file.createdAt).toLocaleDateString() : "")}</span>
                      </div>

                      <button
                        onClick={() => copyToClipboard(file.url)}
                        className={`btn ${isCopied ? "btn-secondary" : "btn-primary"} btn-sm`}
                        style={{
                          width: "100%",
                          padding: "8px",
                          fontSize: "0.75rem",
                          borderColor: isCopied ? "var(--success)" : "transparent",
                          color: isCopied ? "var(--success)" : "white"
                        }}
                      >
                        {isCopied ? (
                          <>
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                            <span>Copied URL!</span>
                          </>
                        ) : (
                          <>
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
                            <span>Copy URL Link</span>
                          </>
                        )}
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
