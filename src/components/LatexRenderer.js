"use client";

import { useRef } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

// Decode HTML entities (like &lt; to <, &amp; to &, etc.)
function decodeHtmlEntities(text) {
  if (!text) return "";
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

// Escape HTML
function escapeHtml(text) {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderLatexInHtml(html) {
  if (!html) return "";

  // 1. Process Display Math: $$ ... $$
  let processed = html;
  processed = processed.replace(/\$\$(.*?)\$\$/gs, (match, formula) => {
    try {
      const decodedFormula = decodeHtmlEntities(formula).trim();
      return `<div class="katex-display-block my-4 flex justify-center overflow-x-auto w-full select-text py-2">${katex.renderToString(decodedFormula, { displayMode: true, throwOnError: true })}</div>`;
    } catch (err) {
      return `<div class="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 p-2.5 rounded-xl text-red-600 dark:text-red-400 text-xs my-2 font-mono">
        <strong>Invalid LaTeX:</strong> ${escapeHtml(err.message)}
        <code class="block mt-1 text-[10px] bg-red-100 dark:bg-red-900/40 p-1 rounded overflow-x-auto">${escapeHtml(formula)}</code>
      </div>`;
    }
  });

  // 2. Process Inline Math: $ ... $
  processed = processed.replace(/\$((?!\s)[^$]*?(?!\s))\$/g, (match, formula) => {
    // If it contains HTML tags, skip it
    if (/<[^>]*>/g.test(formula)) {
      return match;
    }
    try {
      const decodedFormula = decodeHtmlEntities(formula).trim();
      return `<span class="katex-inline-block px-0.5 select-text">${katex.renderToString(decodedFormula, { displayMode: false, throwOnError: true })}</span>`;
    } catch (err) {
      return `<span class="text-red-500 font-bold border-b border-dashed border-red-400 cursor-help inline-block px-1" title="Invalid Inline LaTeX: ${escapeHtml(err.message)}">${escapeHtml(match)}</span>`;
    }
  });

  return processed;
}

export default function LatexRenderer({ html, className = "" }) {
  const containerRef = useRef(null);

  const renderedHtml = renderLatexInHtml(html);

  return (
    <div
      ref={containerRef}
      className={`latex-rendered-content select-text prose prose-slate max-w-none dark:prose-invert text-sm text-[var(--text-primary)] leading-relaxed font-sans ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
}
