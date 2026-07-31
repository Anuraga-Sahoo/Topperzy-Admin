"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { useState, useEffect } from "react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Highlighter,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Quote,
  Terminal,
  Minus,
  Link2,
  Image as ImageIcon,
  Table as TableIcon,
  Undo2,
  Redo2,
  Loader2,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Plus,
  Trash2,
} from "lucide-react";

export default function QuestionEditor({ value, onChange, placeholder = "Enter question content..." }) {
  const [isUploading, setIsUploading] = useState(false);

  // Configure TipTap Editor
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: { keepMarks: true, keepAttributes: false },
        orderedList: { keepMarks: true, keepAttributes: false },
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "editor-link text-blue-600 underline font-semibold cursor-pointer",
        },
      }),
      Image.configure({
        inline: true,
        allowBase64: true,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Subscript,
      Superscript,
    ],
    content: value || "",
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: "prose prose-slate dark:prose-invert max-w-none focus:outline-none min-h-[160px] p-4 text-[var(--text-primary)] text-sm",
        placeholder: placeholder,
      },
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
          const file = event.dataTransfer.files[0];
          uploadAndInsertImage(file);
          return true;
        }
        return false;
      },
      handlePaste: (view, event, slice) => {
        if (event.clipboardData && event.clipboardData.files && event.clipboardData.files[0]) {
          const file = event.clipboardData.files[0];
          uploadAndInsertImage(file);
          return true;
        }
        return false;
      },
    },
  });

  // Keep TipTap state synced with parent initial load
  useEffect(() => {
    if (editor && value !== undefined && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  if (!editor) return null;

  // Image Upload logic to Cloudinary
  const uploadAndInsertImage = async (file) => {
    if (!file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload/editor-image", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to upload image.");
      }

      const data = await res.json();
      editor.chain().focus().setImage({ src: data.secure_url }).run();
    } catch (err) {
      console.error("Editor Image Upload Error:", err);
      alert(err.message || "Failed to upload image inside editor.");
    } finally {
      setIsUploading(false);
    }
  };

  const triggerLocalImageUpload = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = e.target.files?.[0];
      if (file) uploadAndInsertImage(file);
    };
    input.click();
  };

  const addLink = () => {
    const url = window.prompt("Enter Web Link URL (e.g. https://google.com):");
    if (url) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
  };

  const insertTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  return (
    <div className="relative border border-[var(--border-color)] rounded-xl bg-[var(--bg-secondary)] overflow-hidden transition-all duration-300 shadow-sm focus-within:ring-2 focus-within:ring-blue-600/10 focus-within:border-blue-600 w-full">
      {isUploading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center gap-2.5 bg-[var(--bg-primary)]/80 backdrop-blur-xs text-[var(--text-primary)] font-semibold text-xs">
          <Loader2 size={14} className="animate-spin text-blue-600" />
          <span>Uploading asset to Cloudinary...</span>
        </div>
      )}

      {/* Sticky Editor Toolbar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center gap-1 p-2 bg-slate-50/50 dark:bg-slate-900/30 border-b border-[var(--border-color)] select-none">
        
        {/* Headings dropdown */}
        <select
          onChange={(e) => {
            const val = e.target.value;
            if (val === "paragraph") editor.chain().focus().setParagraph().run();
            else editor.chain().focus().toggleHeading({ level: parseInt(val, 10) }).run();
          }}
          value={
            editor.isActive("heading", { level: 1 }) ? "1" :
            editor.isActive("heading", { level: 2 }) ? "2" :
            editor.isActive("heading", { level: 3 }) ? "3" : "paragraph"
          }
          className="bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-md px-2 py-1 text-[11px] font-bold outline-none cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <option value="paragraph">Paragraph</option>
          <option value="1">H1</option>
          <option value="2">H2</option>
          <option value="3">H3</option>
        </select>

        <div className="w-[1px] h-4 bg-[var(--border-color)] mx-1" />

        {/* Basic formats */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("bold") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Bold"
        >
          <Bold size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("italic") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Italic"
        >
          <Italic size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("underline") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Underline"
        >
          <UnderlineIcon size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("strike") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Strikethrough"
        >
          <Strikethrough size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("highlight") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Highlight"
        >
          <Highlighter size={13} />
        </button>

        <div className="w-[1px] h-4 bg-[var(--border-color)] mx-1" />

        {/* Sub / Super script */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleSubscript().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("subscript") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Subscript"
        >
          <SubscriptIcon size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleSuperscript().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("superscript") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Superscript"
        >
          <SuperscriptIcon size={13} />
        </button>

        <div className="w-[1px] h-4 bg-[var(--border-color)] mx-1" />

        {/* Alignments */}
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive({ textAlign: "left" }) ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600"
          }`}
          title="Align Left"
        >
          <AlignLeft size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive({ textAlign: "center" }) ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600"
          }`}
          title="Align Center"
        >
          <AlignCenter size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive({ textAlign: "right" }) ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600"
          }`}
          title="Align Right"
        >
          <AlignRight size={13} />
        </button>

        <div className="w-[1px] h-4 bg-[var(--border-color)] mx-1" />

        {/* Lists */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("bulletList") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Bullet List"
        >
          <List size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("orderedList") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600 hover:bg-blue-50/50"
          }`}
          title="Numbered List"
        >
          <ListOrdered size={13} />
        </button>

        <div className="w-[1px] h-4 bg-[var(--border-color)] mx-1" />

        {/* Blockquote and Lines */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("blockquote") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600"
          }`}
          title="Blockquote"
        >
          <Quote size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("codeBlock") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600"
          }`}
          title="Code Block"
        >
          <Terminal size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className="p-1.5 rounded transition-all cursor-pointer text-[var(--text-secondary)] hover:text-blue-600"
          title="Horizontal Line"
        >
          <Minus size={13} />
        </button>

        <div className="w-[1px] h-4 bg-[var(--border-color)] mx-1" />

        {/* Elements Insertion */}
        <button
          type="button"
          onClick={addLink}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("link") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600"
          }`}
          title="Add Link"
        >
          <Link2 size={13} />
        </button>

        <button
          type="button"
          onClick={triggerLocalImageUpload}
          className="p-1.5 rounded transition-all cursor-pointer text-[var(--text-secondary)] hover:text-blue-600"
          title="Insert Image"
        >
          <ImageIcon size={13} />
        </button>

        <button
          type="button"
          onClick={insertTable}
          className={`p-1.5 rounded transition-all cursor-pointer ${
            editor.isActive("table") ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] hover:text-blue-600"
          }`}
          title="Insert Table"
        >
          <TableIcon size={13} />
        </button>

        {/* Table helper menu */}
        {editor.isActive("table") && (
          <div className="flex items-center gap-0.5 border-l border-[var(--border-color)] pl-1.5 ml-1">
            <button
              type="button"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              className="px-1 py-0.5 text-[9px] font-extrabold bg-[var(--bg-primary)] hover:bg-slate-200 border border-[var(--border-color)] text-[var(--text-secondary)] rounded transition-all cursor-pointer"
              title="Add Column"
            >
              +Col
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().addRowAfter().run()}
              className="px-1 py-0.5 text-[9px] font-extrabold bg-[var(--bg-primary)] hover:bg-slate-200 border border-[var(--border-color)] text-[var(--text-secondary)] rounded transition-all cursor-pointer"
              title="Add Row"
            >
              +Row
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().deleteTable().run()}
              className="p-1 text-red-500 hover:bg-red-50 rounded transition-all cursor-pointer"
              title="Delete Table"
            >
              <Trash2 size={11} />
            </button>
          </div>
        )}

        <div className="w-[1px] h-4 bg-[var(--border-color)] mx-1" />

        {/* Undo/Redo */}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className="p-1.5 rounded text-[var(--text-secondary)] hover:text-blue-600 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          title="Undo"
        >
          <Undo2 size={13} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className="p-1.5 rounded text-[var(--text-secondary)] hover:text-blue-600 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          title="Redo"
        >
          <Redo2 size={13} />
        </button>

        {/* Color picker */}
        <input
          type="color"
          onInput={(e) => editor.chain().focus().setColor(e.target.value).run()}
          value={editor.getAttributes("textStyle").color || "#ffffff"}
          className="w-5 h-5 rounded-full border border-[var(--border-color)] cursor-pointer overflow-hidden p-0 bg-transparent outline-none flex-shrink-0"
          title="Text Color"
        />

        {/* LaTeX guide help badge */}
        <div className="ml-auto text-[9px] text-[var(--text-muted)] font-extrabold border border-dashed border-[var(--border-color)] px-1.5 py-0.5 rounded uppercase select-none">
          LaTeX: $inline$ or $$display$$
        </div>

      </div>

      {/* Editor text area */}
      <div className="editor-rich-content min-h-[160px] bg-[var(--bg-secondary)]">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
