"use client";

import { use, useEffect, useState } from "react";
import BlogForm from "@/components/BlogForm";
import { Loader2, AlertTriangle } from "lucide-react";

export default function EditBlogPage({ params }) {
  // Await the Next.js 16 promise-based route parameters
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;

    const fetchBlog = async () => {
      try {
        const res = await fetch(`/api/blogs/${id}`);
        if (res.ok) {
          const data = await res.json();
          setBlog(data);
        } else {
          const err = await res.json();
          setError(err.error || "Failed to load blog data.");
        }
      } catch (err) {
        console.error(err);
        setError("Error loading blog details.");
      } finally {
        setLoading(false);
      }
    };

    fetchBlog();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 size={36} className="animate-spin text-[var(--primary)]" />
        <span className="text-xs font-semibold text-[var(--text-secondary)]">Fetching article state...</span>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="card max-w-md mx-auto p-12 text-center flex flex-col items-center justify-center gap-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl">
        <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500">
          <AlertTriangle size={20} />
        </div>
        <div>
          <h3 className="font-bold text-sm text-[var(--text-primary)]">Failed to load blog</h3>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">{error || "Article could not be found or was soft-deleted."}</p>
        </div>
      </div>
    );
  }

  return <BlogForm initialData={blog} isEdit={true} />;
}
