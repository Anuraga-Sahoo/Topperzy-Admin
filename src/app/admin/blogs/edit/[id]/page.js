"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BlogForm from "@/components/BlogForm";
import { Loader2, AlertTriangle } from "lucide-react";

export default function EditBlogPage({ params }) {
  const router = useRouter();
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
      <div className="w-full min-h-screen bg-[var(--bg-primary)] py-6 px-4 sm:px-6 lg:px-8 font-sans animate-pulse">
        {/* Skeleton Header Bar */}
        <div className="border-b border-[var(--border-color)] py-4 mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800"></div>
            <div className="flex flex-col gap-2">
              <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded"></div>
              <div className="h-3 w-48 bg-slate-200 dark:bg-slate-800 rounded"></div>
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-20 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            <div className="h-9 w-24 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
          </div>
        </div>

        {/* Skeleton Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left main composer column */}
          <div className="lg:col-span-8 flex flex-col gap-8">
            <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
              <div>
                <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded mb-2"></div>
                <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
              </div>
              <div>
                <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded mb-2"></div>
                <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
              </div>
              <div>
                <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded mb-2"></div>
                <div className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
              </div>
              <div>
                <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-2"></div>
                <div className="h-64 w-full bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
              </div>
            </div>
          </div>

          {/* Right sidebar column */}
          <div className="lg:col-span-4 flex flex-col gap-8">
            <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl p-6 flex flex-col gap-5">
              <div className="h-5 w-32 bg-slate-200 dark:bg-slate-800 rounded mb-2"></div>
              <div className="h-10 w-full bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
              <div className="h-10 w-full bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
              <div className="h-10 w-full bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            </div>
            <div className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl p-6 flex flex-col items-center gap-4">
              <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded"></div>
              <div className="w-28 h-28 rounded-full bg-slate-200 dark:bg-slate-800"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="w-full min-h-screen bg-[var(--bg-primary)] py-16 px-4 flex items-center justify-center font-sans">
        <div className="card max-w-md w-full p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-5 bg-[var(--bg-secondary)]/80 backdrop-blur-md border border-[var(--border-color)] rounded-3xl shadow-xl">
          <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 shadow-inner relative">
            <div className="absolute inset-0 rounded-full bg-rose-500/5 animate-ping animate-pulse"></div>
            <AlertTriangle size={24} />
          </div>
          <div className="space-y-2">
            <h3 className="font-extrabold text-lg text-[var(--text-primary)] tracking-tight">Failed to Load Article</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-xs mx-auto">
              {error || "The requested article state could not be resolved or the document has been permanently deleted from storage."}
            </p>
          </div>
          <button
            onClick={() => router.push("/admin/blogs")}
            className="w-full mt-2 py-2.5 px-4 rounded-xl bg-blue-600 text-white hover:bg-blue-700 active:scale-98 transition-all text-xs font-bold shadow-md shadow-blue-500/10 cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return <BlogForm initialData={blog} isEdit={true} />;
}
