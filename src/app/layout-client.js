"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";

export default function LayoutClient({ children }) {
  const pathname = usePathname();
  const router = useRouter();

  const [theme, setTheme] = useState("dark"); // Default to dark for premium aesthetic
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [user, setUser] = useState(null);
  const [dbMode, setDbMode] = useState("");
  const [loading, setLoading] = useState(true);

  // Load theme and session on mount
  useEffect(() => {
    // 1. Theme configuration
    const savedTheme = localStorage.getItem("topperzy_theme");
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }

    // 2. Fetch session details
    if (pathname !== "/login") {
      fetchSession();
    } else {
      setLoading(false);
    }
  }, [pathname]);

  const fetchSession = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const result = await res.json();
        setUser(result.user);
        setDbMode(result.dbMode);
      } else {
        // If not logged in and not on login page, redirect
        router.push("/login");
      }
    } catch (err) {
      console.error("Session fetch failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem("topperzy_theme", nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
  };

  // Helper to resolve title from pathname
  const getPageTitle = (path) => {
    if (path === "/admin/blogs") return "Blog Directory";
    if (path === "/admin/blogs/create") return "Create New Blog";
    if (path.startsWith("/admin/blogs/edit/")) return "Modify Blog";
    if (path === "/admin/exercises") return "Exercise Solutions Directory";
    if (path === "/admin/exercises/create") return "Create Exercise Solution";
    if (path.startsWith("/admin/exercises/edit/")) return "Edit Exercise Solution";

    switch (path) {
      case "/":
        return "Dashboard Overview";
      case "/students":
        return "Students Directory";
      case "/toppers":
        return "Toppers Leaderboard";
      case "/upload":
        return "Media Uploads";
      case "/settings":
        return "System Settings";
      case "/exams":
        return "Exams & Categories";
      case "/quizzes":
        return "Test Papers & Quizzes";
      case "/structure":
        return "Academic Hierarchy";
      case "/contacts":
        return "Support Inbox";
      case "/subscriptions":
        return "Student Subscriptions";
      case "/plans":
        return "Pricing Plans";
      case "/payments":
        return "Payments Ledger";
      default:
        return "Topperzy Admin";
    }
  };

  const isLoginPage = pathname === "/login";

  if (loading && !isLoginPage) {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        width: "100vw",
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
        gap: "16px",
        fontFamily: "var(--font-sans)"
      }}>
        <div className="spinner" style={{ width: "32px", height: "32px", border: "3px solid var(--border-color)", borderTopColor: "var(--primary)" }}></div>
        <span style={{ fontSize: "0.9rem", color: "var(--text-muted)", fontWeight: "500" }}>Initializing panel session...</span>
      </div>
    );
  }

  // Login page layout (no Sidebar / Header)
  if (isLoginPage) {
    return <div data-theme={theme}>{children}</div>;
  }

  return (
    <div className="app-container" data-theme={theme}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className={`main-content ${sidebarOpen ? "" : "collapsed"}`}>
        <Header
          user={user}
          dbMode={dbMode}
          theme={theme}
          toggleTheme={toggleTheme}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          pageTitle={getPageTitle(pathname)}
        />
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
