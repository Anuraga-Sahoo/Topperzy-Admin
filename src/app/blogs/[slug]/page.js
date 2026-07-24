import { notFound } from "next/navigation";
import Link from "next/link";
import { blogService } from "@/lib/blogService";
import {
  Calendar,
  Clock,
  Eye,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from "lucide-react";

// Generate Dynamic SEO Metadata
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const blog = await blogService.getBlogBySlug(slug);

  if (!blog) {
    return {
      title: "Article Not Found - Topperzy",
    };
  }

  const metaTitle = blog.seoTitle || `${blog.title} | Topperzy`;
  const metaDesc = blog.seoDescription || blog.excerpt || "";
  const canonical = blog.canonicalUrl || `https://topperzy.com/blogs/${blog.slug}`;
  const ogImg = blog.coverImage || "https://topperzy.com/images/default-og.jpg";

  return {
    title: metaTitle,
    description: metaDesc,
    alternates: {
      canonical,
    },
    openGraph: {
      title: metaTitle,
      description: metaDesc,
      url: `https://topperzy.com/blogs/${blog.slug}`,
      siteName: "Topperzy",
      type: "article",
      images: [
        {
          url: ogImg,
          width: 1200,
          height: 630,
        },
      ],
      publishedTime: blog.publishedAt || blog.createdAt,
      modifiedTime: blog.updatedAt,
      tags: blog.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDesc,
      images: [ogImg],
    },
  };
}

export default async function PublicBlogDetailPage({ params }) {
  // Await the Next.js 16 parameters promise
  const { slug } = await params;
  
  // Fetch details and increment views on load
  const blog = await blogService.getBlogBySlug(slug, true);
  if (!blog) {
    notFound();
  }

  // Fetch related posts (same category, excluding this one)
  const relatedResult = await blogService.getBlogs({
    category: blog.category,
    status: "Published",
    limit: 4,
  });
  const relatedBlogs = (relatedResult.blogs || []).filter((b) => b._id.toString() !== blog._id.toString()).slice(0, 3);

  // JSON-LD Article Schema
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": blog.title,
    "description": blog.excerpt || blog.seoDescription,
    "image": blog.coverImage || "https://topperzy.com/images/default-og.jpg",
    "datePublished": blog.publishedAt || blog.createdAt,
    "dateModified": blog.updatedAt,
    "author": {
      "@type": "Organization",
      "name": "Topperzy Academy",
      "url": "https://topperzy.com",
    },
    "publisher": {
      "@type": "Organization",
      "name": "Topperzy",
      "logo": {
        "@type": "ImageObject",
        "url": "https://topperzy.com/images/logo.png",
      },
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://topperzy.com/blogs/${blog.slug}`,
    },
  };

  // JSON-LD Breadcrumb Schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://topperzy.com",
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Blogs",
        "item": "https://topperzy.com/blogs",
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": blog.title,
        "item": `https://topperzy.com/blogs/${blog.slug}`,
      },
    ],
  };

  return (
    <article className="min-h-screen bg-[var(--bg-primary)] py-12 px-4 md:px-8">
      
      {/* Inject Structured Schema Script */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="max-w-4xl mx-auto space-y-8 select-none">
        
        {/* Navigation back Link */}
        <Link
          href="/blogs"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--primary)] transition-all bg-[var(--bg-secondary)] border border-[var(--border-color)] px-4 py-2 rounded-xl"
        >
          <ArrowLeft size={14} />
          <span>Blogs Catalog</span>
        </Link>

        {/* Header Metadata */}
        <div className="space-y-4 text-center max-w-3xl mx-auto">
          {blog.category && (
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[var(--primary)] bg-[var(--primary-glow)] px-3 py-1 rounded-full border border-[var(--primary)]/10">
              {blog.category}
            </span>
          )}
          
          <h1 className="text-4xl md:text-6xl font-black text-[var(--text-primary)] font-sans tracking-tight leading-tight">
            {blog.title}
          </h1>

          {blog.excerpt && (
            <p className="text-base md:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl mx-auto italic font-medium">
              {blog.excerpt}
            </p>
          )}

          {/* Inline reading stats */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-[var(--text-muted)] pt-3 border-t border-[var(--border-color)]/60">
            <span className="flex items-center gap-1">
              <Calendar size={13} />
              {new Date(blog.publishedAt || blog.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={13} />
              {blog.readingTime || 1} min read ({blog.wordCount || 0} words)
            </span>
            <span className="flex items-center gap-1">
              <Eye size={13} />
              {blog.views || 0} views
            </span>
            {blog.featured && (
              <span className="flex items-center gap-1 text-[var(--primary)]">
                <Sparkles size={13} />
                Featured Post
              </span>
            )}
          </div>
        </div>

        {/* Cover view */}
        {blog.coverImage && (
          <div className="rounded-3xl overflow-hidden border border-[var(--border-color)] shadow-sm max-w-3xl mx-auto">
            <img
              src={blog.coverImage}
              alt={blog.title}
              className="w-full max-h-[450px] object-cover"
            />
          </div>
        )}

        {/* Tag list */}
        {blog.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 justify-center max-w-xl mx-auto">
            {blog.tags.map((t, i) => (
              <span key={i} className="text-[10px] font-extrabold text-[var(--text-secondary)] bg-[var(--bg-secondary)] border border-[var(--border-color)] px-3 py-1 rounded-md">
                #{t.toUpperCase()}
              </span>
            ))}
          </div>
        )}

        {/* HTML Content renderer */}
        <div
          className="prose prose-slate max-w-3xl mx-auto text-[var(--text-primary)] leading-relaxed font-sans pt-8 border-t border-[var(--border-color)]/60 editor-rich-content select-text"
          dangerouslySetInnerHTML={{ __html: blog.content }}
        />

        {/* Related Articles section */}
        {relatedBlogs.length > 0 && (
          <div className="pt-12 border-t border-[var(--border-color)] space-y-6">
            <h3 className="text-xl font-extrabold text-[var(--text-primary)] font-sans">
              Keep Reading
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedBlogs.map((rel) => (
                <Link
                  key={rel._id}
                  href={`/blogs/${rel.slug}`}
                  className="group bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between hover:border-[var(--primary)] transition-all"
                >
                  <div>
                    <div className="h-32 overflow-hidden bg-[var(--bg-primary)]">
                      {rel.coverImage ? (
                        <img
                          src={rel.coverImage}
                          alt={rel.title}
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                          <BookOpen size={20} />
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <span className="text-[9px] font-extrabold uppercase text-[var(--primary)] tracking-wider">
                        {rel.category || "General"}
                      </span>
                      <h4 className="font-bold text-sm text-[var(--text-primary)] group-hover:text-[var(--primary)] line-clamp-2 leading-tight transition-colors">
                        {rel.title}
                      </h4>
                    </div>
                  </div>
                  <div className="px-4 pb-4 pt-2 text-[9px] text-[var(--text-muted)] font-bold flex items-center justify-between border-t border-[var(--border-color)]/40">
                    <span className="flex items-center gap-1">
                      <Calendar size={10} />
                      {new Date(rel.publishedAt || rel.createdAt).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1 text-[var(--primary)] group-hover:underline">
                      Read <ArrowRight size={9} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      </div>
    </article>
  );
}
