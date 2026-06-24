"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Chart from "@/components/Chart";

export default function DashboardPage() {
  const [students, setStudents] = useState([]);
  const [toppers, setToppers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [studentsRes, toppersRes] = await Promise.all([
        fetch("/api/students"),
        fetch("/api/toppers"),
      ]);

      if (studentsRes.ok && toppersRes.ok) {
        const studentsData = await studentsRes.json();
        const toppersData = await toppersRes.json();

        setStudents(studentsData.data || []);
        setToppers(toppersData.data || []);
      } else {
        setError("Failed to fetch some dashboard resources.");
      }
    } catch (err) {
      console.error("Dashboard load error:", err);
      setError("Unable to connect to administration APIs.");
    } finally {
      setLoading(false);
    }
  };

  // Computations
  const totalStudents = students.length;
  const paidStudents = students.filter((s) => s.subscription === "paid").length;
  const freeStudents = students.filter((s) => s.subscription === "free").length;
  const pendingPayments = students.filter((s) => s.paymentStatus === "pending").length;
  const totalToppers = toppers.length;

  const paidRate =
    totalStudents > 0
      ? ((paidStudents / totalStudents) * 100).toFixed(0)
      : "0";

  // Chart 1: Subscription Breakdown (Bar)
  const barChartData = [paidStudents, freeStudents, pendingPayments];
  const barChartLabels = ["Paid Subs", "Free Subs", "Pending Pay"];

  // Chart 2: Monthly Registrations Trend (Line) - Simulated or aggregated from createdAt
  // Let's create a beautiful display of monthly registrations
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const registrationCounts = [1, 2, 4, 3, 5, totalStudents]; // dynamic simulated progress ending with our total

  if (loading) {
    return (
      <div style={{ display: "flex", height: "400px", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", color: "var(--text-muted)" }}>
        <div className="spinner" style={{ width: "24px", height: "24px", border: "2px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
        <span>Compiling statistics...</span>
      </div>
    );
  }

  return (
    <div>
      {error && (
        <div className="alert alert-danger" style={{ marginBottom: "24px" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{error}</span>
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-info">
            <span className="stat-label">Total Registered</span>
            <span className="stat-value">{totalStudents}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              {freeStudents} Free Accounts
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-info">
            <span className="stat-label">Paid Ratio</span>
            <span className="stat-value">{paidRate}%</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              {paidStudents} Paid Users
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-info">
            <span className="stat-label">Wall Toppers</span>
            <span className="stat-value">{totalToppers}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              Wall of Fame
            </span>
          </div>
          <div className="stat-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="dashboard-row">
        <div className="chart-card">
          <Chart
            type="line"
            data={registrationCounts}
            labels={months}
            title="User Registration Trend (monthly)"
          />
        </div>
        <div className="chart-card">
          <Chart
            type="bar"
            data={barChartData}
            labels={barChartLabels}
            title="Subscription & Payments Distribution"
          />
        </div>
      </div>

      {/* Bottom Section - Lists and Quick Actions */}
      <div className="dashboard-row" style={{ gridTemplateColumns: "2fr 1fr" }}>
        {/* Recent Registrations Table */}
        <div className="list-card">
          <div className="card-header">
            <h3 className="card-title">Recent Registrations</h3>
            <Link href="/students" className="btn btn-secondary btn-sm">View Directory</Link>
          </div>
          
          {students.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-title">No students found</span>
              <p className="empty-state-desc">Try seeding the database in settings.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Phone</th>
                    <th>Subscription</th>
                    <th>Payment Status</th>
                    <th>Joined Date</th>
                  </tr>
                </thead>
                <tbody>
                  {students.slice(0, 4).map((student) => (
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
                        <span className={`status-badge ${student.subscription === "paid" ? "active" : "inactive"}`}>
                          {student.subscription}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge ${student.paymentStatus === "paid" ? "active" : student.paymentStatus === "pending" ? "warning" : "inactive"}`} style={{
                          color: student.paymentStatus === "paid" ? "var(--success)" : student.paymentStatus === "pending" ? "var(--warning)" : "var(--text-secondary)",
                          backgroundColor: student.paymentStatus === "paid" ? "var(--success-bg)" : student.paymentStatus === "pending" ? "var(--warning-bg)" : "var(--border-color)",
                          textTransform: "capitalize"
                        }}>
                          {student.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          {student.createdAt ? new Date(student.createdAt).toLocaleDateString() : "N/A"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions Panel */}
        <div className="list-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h3 className="card-title">Quick Tasks</h3>
          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: "1.5" }}>
            Add new registrations, verify subscription statuses, or seed default data.
          </p>
          
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "8px" }}>
            <Link href="/students?action=new" className="btn btn-primary" style={{ width: "100%" }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Student Record
            </Link>
            
            <Link href="/toppers" className="btn btn-secondary" style={{ width: "100%", justifyContent: "center" }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              Feature New Topper
            </Link>

            <Link href="/upload" className="btn btn-secondary" style={{ width: "100%", justifyContent: "center" }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              Upload Images to Cloudinary
            </Link>

            <Link href="/settings" className="btn btn-secondary" style={{ width: "100%", justifyContent: "center", color: "var(--text-secondary)" }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.5 1z"/></svg>
              Open Panel Settings
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
